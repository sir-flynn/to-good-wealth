import { IcosahedronGeometry, Matrix4, Vector3 } from 'three'
import type { Finish } from '../../sculpt/finish'
import { leaf, limb } from '../../sculpt/organic'
import { bark } from '../../sculpt/palette'
import type { Random } from '../../sculpt/random'
import type { Sculptor } from '../../sculpt/Sculptor'

const GOLDEN_ANGLE = 2.399

/** A dense rounded crown: a soft core bristling with leaves, so its edge never reads as a ball. */
export function shingledFoliage(s: Sculptor, centre: Vector3, size: Vector3, leaves: number, finish: Finish, random: Random): void {
  s.add(new IcosahedronGeometry(1, leaves > 40 ? 1 : 0), finish, new Matrix4().makeScale(size.x * 0.86, size.y * 0.86, size.z * 0.86).setPosition(centre))
  const span = Math.cbrt(size.x * size.y * size.z)
  for (let i = 0; i < leaves; i++) {
    const y = 1 - 1.7 * ((i + 0.5) / leaves)
    const r = Math.sqrt(1 - y * y)
    const out = new Vector3(Math.sin(i * GOLDEN_ANGLE) * r, y, Math.cos(i * GOLDEN_ANGLE) * r)
    const root = centre.clone().add(out.clone().multiply(size).multiplyScalar(0.86))
    // leaves lie over the crown like shingles rather than standing out of it
    const lean = new Vector3(random() - 0.5, random() * 0.6 - 0.5, random() - 0.5).multiplyScalar(2.2)
    leaf(s, root, root.clone().addScaledVector(out.multiplyScalar(0.75).add(lean).normalize(), span * 0.36), span * 0.3, finish)
  }
}

/** A broad garden tree: a short trunk under a heap of overlapping crowns. */
export function broadTree(s: Sculptor, root: Vector3, height: number, spread: number, high: boolean, finish: Finish, random: Random): void {
  limb(s, root, root.clone().add(new Vector3(0, height * 0.5, 0)), height * 0.05, height * 0.035, 6, bark)
  const crowns = high ? 5 : 3
  for (let i = 0; i < crowns; i++) {
    const t = i / (crowns - 1)
    const out = spread * (1 - t) * 0.55
    const size = spread * (0.62 - t * 0.14) * (0.9 + random() * 0.2)
    const at = root.clone().add(new Vector3(Math.sin(i * GOLDEN_ANGLE) * out, height * (0.38 + t * 0.4), Math.cos(i * GOLDEN_ANGLE) * out))
    shingledFoliage(s, at, new Vector3(size, size * 0.85, size), high ? 60 : 26, finish, random)
  }
}
