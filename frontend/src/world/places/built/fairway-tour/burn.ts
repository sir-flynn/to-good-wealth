import { Color } from 'three'
import type { Point, Spot } from '../../kit/building/Faces'
import type { Stand } from '../../kit/parts'
import { chance } from '../../kit/random'
import { shapeOf, values } from '../../kit/shape'
import type { Work } from '../kind'
import { smooth } from '../../kit/noise'
import { bankAt, burnAt, fold, turf } from './links'
import { BED, BRIDGE, BURN, WATER } from './measures'

// The burn: slow water between low walls of field stones, and turf that hangs over them.

const [FROM, TO] = [-61.8, 111.8]
/** The height of its water. */
export const level = () => {
  const [u, v] = BRIDGE.at
  return (turf(u - 5, v) + turf(u + 5, v)) / 2 - WATER
}
/** The foot of its wall on either side, a little within the edge of the turf. */
const foot = (v: number, side: number) => bankAt(v, side) + side * (0.05 * Math.sin(v * 3.1 + side) - 0.14)

/** Spots along it, close together by the bridge where somebody stands. */
function along(near: number, far: number): number[] {
  const all = [FROM]
  while (all[all.length - 1] < TO - far) all.push(all[all.length - 1] + (Math.abs(all[all.length - 1] - BRIDGE.at[1]) < 26 ? near : far))
  return [...all, TO]
}

export function burn(work: Work) {
  const { k, to, detail } = work
  const y = level()
  const line = along(detail.corners ? 0.3 : detail.mouldings ? 0.5 : 1.8, detail.mouldings ? 2.4 : 6)
  k.group = 'own burn walls'
  const lips: { position: number[]; normal: number[]; rim: number[] } = { position: [], normal: [], rim: [] }
  line.slice(1).forEach((v1, i) => {
    const v0 = line[i]
    for (const side of [-1, 1]) {
      const spot = (v: number, out: number, h: number): Point => [foot(v, side) + side * out, h, v]
      const [a, b] = side < 0 ? [v1, v0] : [v0, v1]
      const edge = (v: number) => turf(bankAt(v, side), v)
      const M = (v: number, h: number): Spot => [v, h]
      // a wall that leans back a little, and dark wet stones at its foot
      k.quad('fieldstone', spot(a, 0, y - BED + WATER), spot(b, 0, y - BED + WATER), spot(b, 0.02, y + 0.16), spot(a, 0.02, y + 0.16), '#4f4a3a', [M(a, 0), M(b, 0), M(b, 0.6), M(a, 0.6)])
      k.quad('fieldstone', spot(a, 0.02, y + 0.16), spot(b, 0.02, y + 0.16), spot(b, 0.12, edge(b) - 0.02), spot(a, 0.12, edge(a) - 0.02), '#76715f', [M(a, 0.6), M(b, 0.6), M(b, 1.3), M(a, 1.3)])
      // turf that droops over its edge, and is ragged below
      const hang = (v: number) => 0.15 + 0.07 * Math.sin(v * 2.3 + side) + 0.1 * Math.abs(Math.sin(v * 37.7 + side))
      const ring = (v: number): Point[] => {
        const u = bankAt(v, side) + side * 0.34
        return [[u, turf(u, v) + 0.036, v], [foot(v, side) - side * 0.05, edge(v) + 0.025, v], [foot(v, side) - side * 0.1, edge(v) - hang(v), v]]
      }
      const [p, q] = [ring(a), ring(b)]
      for (const [n, out] of [[0, 0], [1, 0.8]]) {
        const c = [p[n + 1], q[n + 1], q[n], p[n]]
        for (const j of [0, 1, 2, 0, 2, 3]) {
          lips.position.push(...c[j])
          const long = Math.hypot(out, 1)
          lips.normal.push(-side * out / long * 0.4, 1 / long, 0)
          lips.rim.push(100 + (n && j < 2 ? 1 : 0), fold(c[j][0], c[j][2]) / 0.9)
        }
      }
    }
  })
  to.add(shapeOf({ position: values(lips.position, 3), normal: values(lips.normal, 3), rim: values(lips.rim, 2) }), { name: 'links edge', frame: 'building', finish: 'turf', receives: true })
  for (const [v, way] of [[FROM, 1], [TO, -1]]) { // where it goes under the ground at either end
    const [a, b] = [burnAt(v) - BURN * way, burnAt(v) + BURN * way]
    k.quad('fieldstone', [a, y - 0.5, v], [b, y - 0.5, v], [b, turf(b, v) + 0.05, v], [a, turf(a, v) + 0.05, v], '#5d5446')
  }

  const position: number[] = []
  const edge: number[] = []
  const wet = along(1.6, 5)
  wet.slice(1).forEach((v1, i) => {
    const v0 = wet[i]
    const c = [[burnAt(v0) - BURN, y, v0, -1], [burnAt(v1) - BURN, y, v1, -1], [burnAt(v1) + BURN, y, v1, 1], [burnAt(v0) + BURN, y, v0, 1]]
    for (const n of [0, 1, 2, 0, 2, 3]) {
      position.push(...c[n].slice(0, 3))
      edge.push(c[n][3])
    }
  })
  to.add(shapeOf({ position: values(position, 3), normal: values(position.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3), edge: values(edge, 1) }), { name: 'burn', frame: 'building', finish: 'burn', receives: true })
  fringe(work, y)
}

/** Long grass along its edges that leans over the water, and rushes that stand in it. */
function fringe({ to, detail, whole }: Work, y: number) {
  const random = chance(71)
  const hanging: Stand[] = []
  const rushes: Stand[] = []
  // on small screens there would be so few that they look like twigs: the edge of the turf does without
  const many = detail.corners ? 1250 : whole ? 760 : 0
  for (let i = 0; i < many; i++) {
    const side = random() < 0.5 ? -1 : 1
    const near = random() < 0.75
    const v = near ? BRIDGE.at[1] + (random() - 0.5) * 44 : FROM + random() * (TO - FROM)
    const u = bankAt(v, side) + side * (random() ** 2 * 0.5 - 0.12)
    if (Math.hypot(u - BRIDGE.at[0], v - BRIDGE.at[1]) < 2.6) continue
    const light = 0.75 + random() * 0.4
    hanging.push({ at: [u, turf(u, v) - 0.02, v], turn: (side > 0 ? Math.PI : 0) + (random() - 0.5) * 1.3, size: [0.9 + random() * 0.7, 0.7 + random() * 0.9, 0.9 + random() * 0.5], colour: new Color(light, light, light * 0.92) })
  }
  const beds = detail.mouldings ? [[9.5, 1], [14, -1], [-8.5, -1], [-15, 1], [24, 1], [-27, -1], [-41, 1], [39, -1]] : [[9.5, 1], [-8.5, -1], [-15, 1]]
  for (const [along, side] of beds) for (let i = 0; i < (whole ? 13 : 5); i++) {
    const v = BRIDGE.at[1] + along + (random() - 0.5) * 2.6
    const light = 0.7 + random() * 0.35
    rushes.push({ at: [burnAt(v) + side * (0.75 + random() * 0.55), y - 0.15, v], turn: random() * 6.3, size: [0.8, 0.75 + random() * 0.5, 0.8], colour: new Color(light * 0.86, light, light * 0.7) })
  }
  to.crowd(to.shape('hanging grass', () => blades(whole ? 8 : 6, 0.27, 'over')), hanging, { name: 'flowers hanging', frame: 'building', finish: 'blades', receives: true })
  to.crowd(to.shape('rushes', () => blades(whole ? 12 : 8, 0.95, 'up')), rushes, { name: 'flowers rushes', frame: 'building', finish: 'blades', receives: true })
}

/** A tuft of flat blades. `over` lets all of them fall towards x. */
function blades(n: number, high: number, way: 'over' | 'up') {
  const random = chance(72)
  const [position, normal, color]: number[][] = [[], [], []]
  const [root, tip] = way === 'up' ? [new Color('#4f6130'), new Color('#9a9a58')] : [new Color('#5f7035'), new Color('#9c9c56')]
  for (let i = 0; i < n; i++) {
    const [z, a] = [(random() - 0.5) * 0.34, (random() - 0.5) * 2]
    const [h, w, x] = [high * (0.6 + random() * 0.5), (way === 'over' ? 0.003 : 0.006) + random() * 0.005, (random() - 0.5) * 0.2]
    const spot = (t: number, side: number): Point => way === 'over'
      ? [x + Math.cos(a) * h * Math.sin(t * 1.4) * 0.34 + side * w * Math.sin(a), h * (0.35 * t - 1.25 * t * t), z + Math.sin(a) * h * t * 0.5 + side * w * Math.cos(a)]
      : [x + Math.cos(a * 3) * h * 0.18 * t * t + side * w, h * t, z + Math.sin(a * 3) * h * 0.18 * t * t + side * w * 0.6]
    for (const [t0, t1] of way === 'over' ? [[0, 0.4], [0.4, 0.72], [0.72, 1]] : [[0, 0.5], [0.5, 1]]) for (const [t, side] of t1 === 1 ? [[t0, -1], [t0, 1], [1, 0]] : [[t0, -1], [t0, 1], [t1, 1], [t0, -1], [t1, 1], [t1, -1]]) {
      position.push(...spot(t, side))
      normal.push(way === 'over' ? 0.4 : 0, 0.9, 0)
      const tone = root.clone().lerp(tip, t * (0.5 + random() * 0.5))
      color.push(tone.r, tone.g, tone.b)
    }
  }
  return shapeOf({ position: values(position, 3), normal: values(normal, 3), color: values(color, 3) })
}

/** Nothing grows on the bridge or in the burn. */
export const dry = (u: number, v: number) => smooth(BURN + 0.1, BURN + 0.5, Math.abs(u - burnAt(v))) * smooth(4.3, 5, Math.hypot(u - BRIDGE.at[0], v - BRIDGE.at[1]))
