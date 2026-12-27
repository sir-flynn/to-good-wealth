import { Vector3 } from 'three'
import { mauveCloth, sageCloth, slateBlue, soil } from '../../kit/finishes'
import { person } from '../../kit/people/person'
import { facing, placer } from '../../kit/placing/placer'
import { placed, stand } from '../../kit/placing/placed'
import { facet } from '../../kit/shapes/facet'
import { loft } from '../../kit/shapes/loft'
import { blend } from '../../kit/shapes/surface'
import { rod } from '../../kit/shapes/solids'
import { sprayFoliage } from '../../kit/plants/sprays'
import { finish } from '../../sculpt/finish'
import type { Finish } from '../../sculpt/finish'
import { leaf } from '../../sculpt/organic'
import * as P from '../../sculpt/palette'
import { prism } from '../../sculpt/prism'
import type { PlanPoint } from '../../sculpt/prism'
import type { Random } from '../../sculpt/random'
import type { Sculptor } from '../../sculpt/Sculptor'
import * as F from './finishes'
import { GROUND, LAWN, LEFT, MIDDLE, RANGE, TERRACE, WING } from './plan'

const labrador = finish('#3a2f3d', 0.6)

/** A clipped yew hedge with crisp shoulders. */
function hedge(s: Sculptor, from: PlanPoint, to: PlanPoint, height: number, high: boolean): void {
  const [dx, dz] = [to[0] - from[0], to[1] - from[1]]
  const [length, half] = [Math.hypot(dx, dz), 0.03]
  const run = facing((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, -Math.atan2(dz, dx))
  placer(s, high ? 0.01 : 0, run)([-length / 2, length / 2], [GROUND - 0.05, GROUND + height], [-half, half], F.yew)
}

/** Mounds of lavender or roses along a bed. */
function border(s: Sculptor, x: readonly [number, number], z: number, count: number, blooms: Finish, high: boolean, random: Random): void {
  const top = TERRACE.top - 0.012
  const misted = blend(F.roseLeaf, blooms, 0.55)
  placer(s, 0)([x[0], x[1]], [GROUND - 0.03, top], [z - 0.032, z + 0.032], soil)
  for (let i = 0; i < count; i++) {
    const at = new Vector3(x[0] + ((i + 0.5) * (x[1] - x[0])) / count, top + 0.012, z)
    sprayFoliage(s, at, new Vector3(0.034, 0.026, 0.03), high ? 8 : 0, 0, i % 2 ? misted : F.roseLeaf, random)
    if (high) for (let k = 0; k < 5; k++) {
      const root = at.clone().add(new Vector3((random() - 0.5) * 0.05, 0.016, (random() - 0.5) * 0.04))
      leaf(s, root, root.clone().add(new Vector3((random() - 0.5) * 0.012, 0.028, (random() - 0.5) * 0.014)), 0.012, blooms)
    }
  }
}

/** A climbing rose trained up the wall beside a window. */
function climber(s: Sculptor, x: number, z: number, height: number, high: boolean, random: Random): void {
  rod(s, [x, GROUND, z + 0.006], [x + 0.01, GROUND + height * 0.8, z + 0.006], 0.004, P.bark, 3)
  for (let i = 0; i < (high ? 80 : 20); i++) {
    const t = random() ** 0.8
    const root = new Vector3(x + (random() - 0.5) * (0.02 + t * 0.012), GROUND + 0.03 + t * height, z + 0.004 + random() * 0.012)
    const tip = root.clone().add(new Vector3((random() - 0.5) * 0.03, (random() - 0.6) * 0.03, 0.006 + random() * 0.008))
    leaf(s, root, tip, high ? 0.021 : 0.03, i % 4 ? F.roseLeaf : F.rose)
  }
}

/** A striped canvas deckchair, facing +z. */
function deckchair(s: Sculptor, x: number, z: number, yaw: number, stripe: Finish, high: boolean): void {
  placed(s, stand([x, TERRACE.top, z], { yaw }), (p) => {
    for (const side of [-0.024, 0.024]) {
      rod(p, [side, 0, 0.045], [side, 0.075, -0.045], 0.0022, P.teak, 3)
      rod(p, [side, 0, -0.04], [side, 0.036, 0.04], 0.0022, P.teak, 3)
    }
    const stripes = high ? 5 : 1
    for (let i = 0; i < stripes; i++) {
      const [a, b] = [i, i + 1].map((k) => -0.022 + (0.044 * k) / stripes)
      const seat = [[0.036, 0.04], [0.018, 0.012], [0.03, -0.01], [0.075, -0.045]]
      for (let k = 1; k < seat.length; k++) {
        const [[y0, z0], [y1, z1]] = [seat[k - 1], seat[k]]
        facet(p, [new Vector3(a, y0, z0), new Vector3(b, y0, z0), new Vector3(b, y1, z1), new Vector3(a, y1, z1)], i % 2 ? P.linen : stripe)
      }
    }
  })
}

/** Breakfast on the terrace: a round table laid under a parasol. */
function breakfast(s: Sculptor, x: number, z: number, high: boolean): void {
  const [y, sides] = [TERRACE.top, high ? 10 : 6]
  const ring = (r: number, at: number) => Array.from({ length: sides }, (_, i) => {
    const a = (i / sides) * Math.PI * 2
    return new Vector3(x + Math.cos(a) * r, at, z + Math.sin(a) * r)
  })
  prism(s, ring(0.05, 0).map((p): PlanPoint => [p.x, p.z]), y + 0.05, y + 0.055, P.linen)
  rod(s, [x, y, z], [x, y + 0.21, z], 0.0032, P.teak, 4)
  const [rim, apex] = [ring(0.08, y + 0.172), new Vector3(x, y + 0.21, z)]
  rim.forEach((p, i) => facet(s, [p, apex, rim[(i + 1) % sides]], i % 2 ? P.linen : sageCloth))
  if (high) for (const [dx, dz] of [[-0.024, 0.012], [0.026, 0.008], [0.004, -0.028]]) placer(s, 0)([x + dx - 0.006, x + dx + 0.006], [y + 0.055, y + 0.064], [z + dz - 0.006, z + dz + 0.006], F.rose)
}

/** A slatted garden chair whose seat is where a sitting person expects it. */
function chair(s: Sculptor, x: number, z: number, yaw: number, high: boolean): void {
  placed(s, stand([x, TERRACE.top, z], { yaw }), (p) => {
    const put = placer(p, 0)
    put([-0.021, 0.021], [0.024, 0.029], [-0.018, 0.022], P.teak)
    put([-0.021, 0.021], [0.024, 0.072], [-0.022, -0.018], P.teak)
    if (high) for (const side of [-0.019, 0.019]) for (const deep of [-0.018, 0.019]) put([side - 0.002, side + 0.002], [0, 0.024], [deep - 0.002, deep + 0.002], P.teak)
  })
}

/** A black labrador, sitting to attention. */
function dog(s: Sculptor, x: number, y: number, z: number, yaw: number, high: boolean): void {
  placed(s, stand([x, y, z], { yaw, scale: 0.078 }), (p) => {
    const sides = high ? 7 : 4
    loft(p, [[0, 0.02, -0.2, 0.13, 0.1], [0, 0.2, -0.12, 0.15, 0.17], [0, 0.42, 0.02, 0.11, 0.13], [0, 0.6, 0.08, 0.075, 0.09]], sides, labrador)
    loft(p, [[0, 0.7, -0.02, 0.06, 0.07], [0, 0.7, 0.08, 0.09, 0.1], [0, 0.66, 0.2, 0.05, 0.055], [0, 0.65, 0.29, 0.04, 0.035]], sides, labrador)
    for (const side of [-0.07, 0.07]) {
      rod(p, [side, 0.42, 0.07], [side, 0, 0.12], 0.036, labrador, 4)
      leaf(p, new Vector3(side, 0.77, 0.04), new Vector3(side * 1.7, 0.62, 0.07), 0.08, labrador)
    }
  })
}

function lamp(s: Sculptor, x: number, z: number): void {
  const put = placer(s, 0)
  put([x - 0.009, x + 0.009], [TERRACE.top + 0.06, TERRACE.top + 0.085], [z - 0.009, z + 0.009], P.bulb)
  put([x - 0.013, x + 0.013], [TERRACE.top + 0.085, TERRACE.top + 0.091], [z - 0.013, z + 0.013], P.bronze)
}

/** Terrace, striped lawn, borders and hedges, with the household up early to watch the string. */
export function garden(s: Sculptor, high: boolean, random: Random): void {
  const put = placer(s, 0)
  const { x, front, top } = TERRACE
  put([x[0], x[1]], [GROUND - 0.05, top], [RANGE.front - 0.02, front], F.flagstone)
  // a low wall along its edge, open at the steps
  for (const [from, to] of [[x[0], MIDDLE - 0.13], [MIDDLE + 0.13, x[1]]]) {
    put([from, to], [GROUND - 0.02, top + 0.034], [front - 0.026, front], F.softBrick)
    put([from - 0.004, to + 0.004], [top + 0.034, top + 0.043], [front - 0.032, front + 0.006], F.flagstone)
  }
  for (const side of [-1, 1]) {
    const post = MIDDLE + side * 0.13
    put([post - 0.02, post + 0.02], [GROUND - 0.02, top + 0.052], [front - 0.034, front + 0.008], F.softBrick)
    put([post - 0.025, post + 0.025], [top + 0.052, top + 0.061], [front - 0.039, front + 0.013], F.flagstone)
    lamp(s, post, front - 0.013)
  }
  put([MIDDLE - 0.11, MIDDLE + 0.11], [GROUND - 0.02, GROUND + 0.01], [front, front + 0.035], F.flagstone)

  // mown up and down, away from the house
  const stripes = 12
  const width = (LAWN.x[1] - LAWN.x[0]) / stripes
  for (let i = 0; i < stripes; i++) {
    const from = LAWN.x[0] + i * width
    put([from, from + width], [GROUND - 0.03, GROUND + 0.005], [LAWN.back - 0.01, LAWN.front], i % 2 ? F.lawnStripe : F.lawn, { bevel: 0 })
  }
  border(s, [x[0] + 0.02, MIDDLE - 0.17], front + 0.036, high ? 10 : 6, F.lavender, high, random)
  border(s, [MIDDLE + 0.17, x[1] - 0.02], front + 0.036, high ? 14 : 8, F.lavender, high, random)

  const [a, b, end] = [LAWN.x[0] - 0.02, LAWN.x[1] + 0.02, LAWN.front + 0.02]
  hedge(s, [a, end], [MIDDLE - 0.13, end], 0.062, high)
  hedge(s, [MIDDLE + 0.13, end], [b, end], 0.062, high)
  hedge(s, [a, LAWN.back - 0.3], [a, end - 0.03], 0.1, high)
  for (const side of [-1, 1]) {
    const post = MIDDLE + side * 0.13
    put([post - 0.034, post + 0.034], [GROUND - 0.05, GROUND + 0.11], [end - 0.034, end + 0.034], F.yew, { bevel: high ? 0.01 : 0 })
  }

  put([MIDDLE - 0.096, MIDDLE + 0.096], [GROUND - 0.03, GROUND + 0.008], [end - 0.04, end + 0.03], F.flagstone)

  for (const side of [-1, 1]) climber(s, MIDDLE + side * (WING.offset - WING.half - 0.017), RANGE.front, 0.4, high, random)
  climber(s, LEFT + 0.035, WING.front, 0.4, high, random)

  const detail = high ? 'high' : 'low'
  breakfast(s, 0.35, -0.055, high)
  chair(s, 0.272, -0.075, 1.3, high)
  chair(s, 0.43, -0.065, -1.4, high)
  person(s, detail, { at: [0.272, top + 0.03, -0.075], height: 0.125, yaw: 1.3, top: mauveCloth, kind: 1, sitting: true, reaching: true })
  deckchair(s, 0.525, -0.13, 0.25, slateBlue, high)
  deckchair(s, 0.61, -0.11, 0.1, finish('#a9614f', 0.85), high)
  person(s, detail, { at: [MIDDLE + 0.03, GROUND + 0.005, 0.54], height: 0.128, yaw: 0.35, top: sageCloth, kind: 3 })
  dog(s, MIDDLE - 0.06, GROUND + 0.005, 0.56, 0.3, high)
}
