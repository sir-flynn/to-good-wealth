import { CatmullRomCurve3, Vector3 } from 'three'
import type { Spot } from '../../kit/building/Faces'
import { smooth } from '../../kit/noise'
import { noise } from './Clay'
import { BRIDGE, CREEK, GIANT, HALL, LIFT, LOOP, OURS, PATH, REST, SIGHTS, WALK, WALK_WIDE } from './measures'

const RAD = Math.PI / 180

/** A line bent evenly through a few spots. */
export const bent = (through: readonly Spot[], pieces: number): Spot[] => new CatmullRomCurve3(through.map(([u, v]) => new Vector3(u, 0, v)), false, 'centripetal').getSpacedPoints(pieces).map(({ x, z }): Spot => [x, z])
/** Metres from a line. */
export function off(line: readonly Spot[], u: number, v: number): number {
  let least = Infinity
  for (let i = 1; i < line.length; i++) {
    const [[a, b], [c, d]] = [line[i - 1], line[i]]
    const [p, q] = [c - a, d - b]
    const t = Math.min(1, Math.max(0, ((u - a) * p + (v - b) * q) / (p * p + q * q)))
    least = Math.min(least, (u - a - p * t) ** 2 + (v - b - q * t) ** 2)
  }
  return Math.sqrt(least)
}

const WAY: Spot = [Math.sin(CREEK.way * RAD), -Math.cos(CREEK.way * RAD)]
const winds = (along: number) => 1.1 * Math.sin(along * 0.13) + 0.5 * Math.sin(along * 0.31 + 1)
/** The middle of the creek, so many metres down it. */
export const creekAt = (along: number, aside = 0): Spot => {
  const right = winds(along) + aside
  return [CREEK.at[0] + WAY[0] * along - WAY[1] * right, CREEK.at[1] + WAY[1] * along + WAY[0] * right]
}
/** How far down the creek a spot is, and how far beside it. */
export function byCreek(u: number, v: number): [along: number, aside: number] {
  const [a, b] = [u - CREEK.at[0], v - CREEK.at[1]]
  const along = a * WAY[0] + b * WAY[1]
  return [along, -a * WAY[1] + b * WAY[0] - winds(along)]
}

const PATHS = [bent(PATH, 60), bent(LOOP, 30)] as const
export const offPath = (u: number, v: number) => Math.min(off(PATHS[0], u, v), off(PATHS[1], u, v))
/** Metres from where anybody looks along. */
export const offSight = (u: number, v: number) => Math.min(...SIGHTS.map((line) => off(line, u, v)))
/** Whether the camera passes there, or looks at it from close by, when a hand leads it round: from as far as the door, and from half as far. */
export const onRound = (u: number, v: number, wide = 0) => {
  const out = Math.hypot(u - REST.at[0], v - REST.at[1]) / REST.away
  return (out < 1.06 + wide / REST.away && out > 0.6 - wide / REST.away) || (!wide && out < 0.5 && out > 0.26)
}
const PLANKS = bent(WALK, 24)
export const offWalk = (u: number, v: number) => off(PLANKS, u, v)
/** How far out of the hall a spot is: under 1 within it. */
export function outOfHall(u: number, v: number): number {
  const [a, b] = [u - HALL.at[0], v - HALL.at[1]]
  const [s, c] = [Math.sin(HALL.way * RAD), -Math.cos(HALL.way * RAD)]
  return Math.hypot((a * s + b * c) / HALL.long, (b * s - a * c) / HALL.wide)
}

/** What stands on the floor: where, and how thick it is at its foot. */
export interface Foot { at: Spot; thick: number }

/** The floor of the forest as it is drawn: the land, with hollows, mounds about the great trees, a trodden path and the bed of the creek. */
export function floorOf(at: (u: number, v: number) => number, feet: readonly Foot[]) {
  const mounds = feet.filter(({ thick }) => thick > 0.45)
  /** The creek runs evenly, whatever its banks do. */
  const water = (along: number) => [-9, -4.5, 0, 4.5, 9].reduce((sum, each) => sum + at(...creekAt(along + each)), 0) / 5 + LIFT - 0.3
  const floor = (u: number, v: number) => {
    const path = offPath(u, v)
    const rough = 0.25 + 0.75 * smooth(0.7, 2.6, path)
    let y = at(u, v) + LIFT + ((noise(u * 0.17 + 5, v * 0.17) - 0.5) * 0.5 + (noise(u * 0.7, v * 0.7 + 9) - 0.5) * 0.2) * rough - 0.06 * smooth(1.3, 0.5, path)
    for (const { at: [a, b], thick } of mounds) {
      const far = Math.hypot(u - a, v - b) / thick
      if (far < 5) y += 0.2 * Math.min(1.6, thick) * Math.exp(-far * far / 4) * rough
    }
    const [along, aside] = byCreek(u, v)
    const over = Math.abs(aside)
    if (over < 7) {
      const surface = water(along)
      const bank = Math.max(y, surface + 0.22) + 0.14 * Math.exp(-((over - 3) ** 2))
      y = surface - CREEK.deep + (bank - surface + CREEK.deep) * smooth(CREEK.wide / 2 - 0.5, CREEK.wide / 2 + 0.75 + 0.5 * noise(along * 0.9, aside > 0 ? 1 : 7), over)
    }
    return y
  }
  return { floor, water }
}

/** Whether something so wide may grow at a spot: not on the path, in the water, on the planks or the log bridge, nor against a tree. */
export function freeOf(feet: readonly Foot[]) {
  return (u: number, v: number, wide: number) => Math.hypot(u, v) < OURS && offPath(u, v) > 0.75 + wide && Math.abs(byCreek(u, v)[1]) > CREEK.wide / 2 + 0.3 + wide * 0.5 && offWalk(u, v) > WALK_WIDE / 2 + wide * 0.8
    && Math.hypot(u - GIANT.at[0], v - GIANT.at[1]) > 2.9 + wide * 0.5 && off([BRIDGE.from, [BRIDGE.from[0] + Math.sin(BRIDGE.way * RAD) * BRIDGE.long, BRIDGE.from[1] - Math.cos(BRIDGE.way * RAD) * BRIDGE.long]], u, v) > 0.6 + wide
    && feet.every(({ at: [a, b], thick }) => Math.hypot(u - a, v - b) > thick * 1.25 + wide * 0.45)
}
