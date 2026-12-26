import { Matrix4, TorusGeometry, Vector3 } from 'three'
import { limb } from '../../sculpt/organic'
import * as P from '../../sculpt/palette'
import { seeded } from '../../sculpt/random'
import type { Sculptor } from '../../sculpt/Sculptor'
import { placer } from '../../kit/placing/placer'
import { turned } from '../../kit/turned/smooth'
import { newTimber } from './tuff'

/** A ladder from the pit floor to the eaves. */
function ladder(s: Sculptor, foot: Vector3, head: Vector3, high: boolean): void {
  const side = new Vector3(0.036, 0, 0)
  for (const k of [-1, 1]) limb(s, foot.clone().addScaledVector(side, k), head.clone().addScaledVector(side, k), 0.006, 0.006, 4, P.timberDark)
  const rungs = high ? 18 : 10
  for (let i = 1; i < rungs; i++) {
    const p = foot.clone().lerp(head, i / rungs)
    limb(s, p.clone().sub(side), p.clone().add(side), 0.004, 0.004, 3, P.timberDark)
  }
}

/** What the builders have left at the front of the pit: timber on bearers, a trestle bench, lime tubs and a coil of rope. */
export function siteGoods(s: Sculptor, high: boolean): void {
  const random = seeded(7)
  const stack = placer(s, 0, new Matrix4().makeRotationY(0.12).setPosition(0.86, 0.1, 1.16))
  for (const x of [-0.26, 0.2]) stack([x, x + 0.03], [0, 0.03], [-0.12, 0.12], P.timberDark)
  for (let layer = 0; layer < 3; layer++) {
    for (let i = 0; i < 4 - layer; i++) {
      const z = -0.11 + layer * 0.025 + i * 0.056
      const slip = (random() - 0.5) * 0.05
      stack([-0.36 + slip, 0.36 + slip], [0.03 + layer * 0.03, 0.057 + layer * 0.03], [z, z + 0.048], newTimber)
    }
  }

  const bench = placer(s, 0, new Matrix4().makeRotationY(-0.2).setPosition(-0.82, 0.1, 1.14))
  bench([-0.2, 0.2], [0.13, 0.146], [-0.07, 0.07], newTimber)
  for (const x of [-0.15, 0.13]) for (const z of [-0.06, 0.045]) bench([x, x + 0.016], [0, 0.13], [z, z + 0.016], P.timberDark)
  bench([-0.12, 0.09], [0.146, 0.148], [-0.05, 0.05], P.linen)
  bench([0.12, 0.17], [0.146, 0.17], [-0.02, 0.02], P.bronze)

  const sides = high ? 12 : 7
  for (const [x, z] of [[-0.46, 1.24], [-0.36, 1.16]]) {
    turned(s, [[0.036, 0], [0.044, 0.07], [0.038, 0.07], [0.036, 0.055], [0.001, 0.055]], new Vector3(x, 0.1, z), sides, P.plaster)
  }
  for (let i = 0; i < 3; i++) {
    const coil = new Matrix4().makeRotationX(Math.PI / 2).setPosition(0.36, 0.109 + i * 0.014, 1.24)
    s.add(new TorusGeometry(0.05 - i * 0.004, 0.008, 5, high ? 16 : 8), P.linen, coil)
  }
  ladder(s, new Vector3(-0.72, 0.1, 0.72), new Vector3(-0.62, 1.44, 0.32), high)
}
