import { Vector3 } from 'three'
import type { Detail } from '../../materials/solid'
import type { Finish } from '../../sculpt/finish'
import { leaf, limb } from '../../sculpt/organic'
import { bark } from '../../sculpt/palette'
import type { Random } from '../../sculpt/random'
import type { Sculptor } from '../../sculpt/Sculptor'
import { leafDark, leafLight } from '../finishes'
import { ball } from '../shapes/solids'
import type { Point } from '../shapes/solids'

const around = (random: Random) => {
  const yaw = random() * Math.PI * 2
  const lift = random() * 2 - 1
  const flat = Math.sqrt(1 - lift * lift)
  return new Vector3(Math.cos(yaw) * flat, lift, Math.sin(yaw) * flat)
}

/** Foliage: a cloud of loose leaves round a dark heart, so light falls through its edge. */
export function looseFoliage(s: Sculptor, centre: Point, size: Point, leaves: number, random: Random, dark: Finish = leafDark, light: Finish = leafLight): void {
  ball(s, centre, [size[0] * 0.5, size[1] * 0.5, size[2] * 0.5], 0, dark)
  const reach = Math.max(...size)
  for (let i = 0; i < leaves; i++) {
    const out = around(random)
    const root = new Vector3(...centre).add(out.clone().multiply(new Vector3(...size)).multiplyScalar(0.36 + random() * 0.46))
    const tip = root.clone().addScaledVector(out.add(around(random).multiplyScalar(0.9)), reach * 0.38)
    leaf(s, root, tip, reach * 0.27, i % 3 ? light : dark)
  }
}

/** A spreading tree. `flat` squashes the crown, for the umbrella trees of East Africa. */
export function tree(s: Sculptor, root: Point, height: number, detail: Detail, random: Random, options: { flat?: number; dark?: Finish; light?: Finish } = {}): void {
  const { flat = 1, dark, light } = options
  const base = new Vector3(...root)
  const fork = base.clone().add(new Vector3(height * 0.03, height * 0.42, 0))
  limb(s, base, fork, height * 0.045, height * 0.03, 6, bark)
  const clumps = detail === 'high' ? 5 : 4
  for (let i = 0; i < clumps; i++) {
    const yaw = (i / (clumps - 1)) * Math.PI * 2 + random() * 0.5
    const spread = i === 0 ? 0 : height * (0.2 + random() * 0.05) * (flat < 1 ? 1.3 : 1)
    const lift = height * (i === 0 ? 0.42 : 0.26 + random() * 0.08) * (flat < 1 ? 0.9 : 1)
    const at = fork.clone().add(new Vector3(Math.cos(yaw) * spread, lift, Math.sin(yaw) * spread))
    limb(s, fork, at, height * 0.022, height * 0.01, 4, bark)
    const r = height * (0.19 + random() * 0.03)
    looseFoliage(s, [at.x, at.y, at.z], [r, r * 0.85 * flat, r], detail === 'high' ? 74 : 13, random, dark, light)
  }
}
