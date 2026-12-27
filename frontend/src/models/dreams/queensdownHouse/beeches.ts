import { Vector3 } from 'three'
import { sprayFoliage } from '../../kit/plants/sprays'
import type { Finish } from '../../sculpt/finish'
import { limb } from '../../sculpt/organic'
import type { Random } from '../../sculpt/random'
import type { Sculptor } from '../../sculpt/Sculptor'
import * as F from './finishes'

/** Masses of leaves around the crown: how far out, how high, and how large for the tree. */
const LOW_RING = { out: 0.5, up: 0.47, size: 0.62 }
const HEAD = { up: 0.76, size: 0.72 }

/** A beech: a smooth grey trunk under a broad dome that comes low all round. `leaves` is how many sprays each mass carries. */
export function beech(s: Sculptor, root: Vector3, height: number, spread: number, leaves: number, finish: Finish, high: boolean, random: Random): void {
  const at = (t: number, x = 0, z = 0) => root.clone().add(new Vector3(x * spread, height * t, z * spread))
  const mass = (centre: Vector3, size: number) => sprayFoliage(s, centre, new Vector3(spread * size, Math.min(height * 0.2, spread * size * 1.15), spread * size), leaves, 0, finish, random)
  limb(s, at(-0.05), at(0.6), height * 0.034, height * 0.018, high ? 7 : 4, F.beechBark)
  const ring = 4
  const turn = random() * 6
  for (let i = 0; i < ring; i++) {
    const a = turn + (i / ring) * Math.PI * 2
    const centre = at(LOW_RING.up + random() * 0.1, Math.cos(a) * LOW_RING.out, Math.sin(a) * LOW_RING.out)
    limb(s, at(0.24), centre, height * 0.015, height * 0.007, 3, F.beechBark)
    mass(centre, LOW_RING.size)
  }
  mass(at(HEAD.up), HEAD.size)
}
