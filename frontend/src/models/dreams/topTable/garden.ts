import { Vector3 } from 'three'
import { finish, PATTERN } from '../../sculpt/finish'
import { leaf, limb } from '../../sculpt/organic'
import * as P from '../../sculpt/palette'
import { seeded } from '../../sculpt/random'
import type { Sculptor } from '../../sculpt/Sculptor'
import { placer } from '../../kit/placing/placer'
import { shingledFoliage } from '../../kit/plants/shingled'
import { turned } from '../../kit/turned/smooth'

export const lawnGreen = finish('#6f7a62', 0.95, { pattern: PATTERN.grass })
const box = finish('#4f5c4c', 0.85)
const tulip = finish('#a04c5c', 0.8)
const salvia = finish('#6f629a', 0.85)
const spray = finish('#d9d2ea', 0.25, { glow: 0.12 })

/** The round pool on the south lawn: a ring of jets inside a bed of red tulips. */
export function fountain(s: Sculptor, at: Vector3, high: boolean): void {
  const sides = high ? 32 : 14
  turned(s, [[0.235, 0], [0.235, 0.012], [0.19, 0.016]], at, sides, box)
  turned(s, [[0.19, 0], [0.19, 0.034], [0.165, 0.034], [0.165, 0.02]], at, sides, P.paleStone)
  turned(s, [[0.166, 0.024], [0.0005, 0.024]], at, sides, P.poolWater)
  const flowers = high ? 90 : 26
  for (let i = 0; i < flowers; i++) {
    const a = i * 2.399
    const r = 0.2 + (i % 3) * 0.013
    const foot = at.clone().add(new Vector3(Math.sin(a) * r, 0.012, Math.cos(a) * r))
    leaf(s, foot, foot.clone().add(new Vector3(0, 0.026, 0.004)), 0.016, tulip)
  }
  const jet = at.clone().add(new Vector3(0, 0.024, 0))
  limb(s, jet, jet.clone().add(new Vector3(0, 0.16, 0)), 0.006, 0.003, 5, spray)
  // two rings of water, the outer thrown wider
  const falls = high ? 18 : 8
  for (let i = 0; i < falls; i++) {
    const a = (i / falls) * Math.PI * 2
    const reach = i % 2 ? 0.13 : 0.075
    const rise = i % 2 ? 0.1 : 0.06
    const arc = (t: number) => jet.clone().add(new Vector3(Math.sin(a) * t * reach, 0.13 + rise * t - (0.13 + rise) * t * t, Math.cos(a) * t * reach))
    const steps = high ? 4 : 2
    for (let k = 0; k < steps; k++) limb(s, arc(k / steps), arc((k + 1) / steps), 0.0028, 0.0014, 3, spray)
  }
}

/** Clipped hedges and flower beds along the foot of the house, broken in the middle for the drive. */
export function hedges(s: Sculptor, high: boolean): void {
  const put = placer(s, high ? 0.01 : 0)
  // the drive that sweeps round under the portico
  put([-1.42, 1.42], [0.095, 0.104], [0.06, 0.16], P.litPaving, { bevel: 0 })
  const random = seeded(31)
  for (const side of [-1, 1]) {
    const x = (a: number, b: number) => (side > 0 ? [a, b] as const : [-b, -a] as const)
    put(x(0.42, 1.38), [0.1, 0.155], [0.19, 0.24], box)
    put(x(0.42, 1.38), [0.1, 0.112], [0.245, 0.295], P.upholstery, { bevel: 0 })
    const flowers = high ? 90 : 22
    for (let i = 0; i < flowers; i++) {
      const foot = new Vector3(side * (0.43 + random() * 0.94), 0.11, 0.252 + random() * 0.038)
      leaf(s, foot, foot.clone().add(new Vector3(0, 0.03, 0.004)), 0.018, foot.z < 0.272 ? tulip : salvia)
    }
    for (const [px, size] of [[0.62, 0.075], [0.8, 0.09], [1.12, 0.085]]) {
      shingledFoliage(s, new Vector3(side * px, 0.15, -0.58), new Vector3(size, size, size * 0.8), high ? 45 : 16, box, random)
    }
  }
}
