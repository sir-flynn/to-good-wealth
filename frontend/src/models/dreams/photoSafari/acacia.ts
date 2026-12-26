import { Vector3 } from 'three'
import type { Random } from '../../sculpt/random'
import type { Sculptor } from '../../sculpt/Sculptor'
import { tube } from '../../kit/shapes/tube'
import type { Station } from '../../kit/shapes/tube'
import { signedNoise } from '../../sculpt/noise'
import { thornBark, thornLeaf, thornShade } from './finishes'
import { leafPad } from './leafPad'

/** An umbrella thorn: a short twisted trunk, limbs fanning up like ribs, and one wide, flat, broken crown. */
export function umbrellaThorn(s: Sculptor, root: Vector3, height: number, spread: number, high: boolean, random: Random): void {
  const at = (x: number, y: number, z: number, r: number): Station => [root.x + x * spread, root.y + y * height, root.z + z * spread, r * height]
  const sides = high ? 10 : 6
  tube(s, [at(0, -0.03, 0, 0.075), at(0.01, 0.05, 0.01, 0.047), at(0.045, 0.2, -0.01, 0.036), at(0.02, 0.36, 0.02, 0.034), at(0.02, 0.44, 0.02, 0.026)], high ? 12 : 6, sides, thornBark)
  const ribs = high ? 9 : 6
  for (let i = 0; i < ribs; i++) {
    const a = (i / ribs) * Math.PI * 2 + random() * 0.4
    const reach = 0.52 + 0.3 * random()
    const [x, z] = [Math.sin(a) * reach, Math.cos(a) * reach]
    const bend = 0.5 + 0.12 * random()
    const rib = tube(s, [at(0.02, 0.34 + 0.05 * random(), 0.02, 0.02), at(x * 0.32, bend, z * 0.32, 0.0145), at(x * 0.7, 0.72, z * 0.7, 0.009), at(x, 0.86, z, 0.004)], high ? 7 : 4, high ? 6 : 4, thornBark)
    if (!high) continue
    const b = a + 0.45
    const fork = rib.at(0.45, 0, 0).add(rib.at(0.45, 0.5, 0)).multiplyScalar(0.5)
    tube(s, [[fork.x, fork.y, fork.z, 0.009 * height], at(Math.sin(b) * reach * 0.7, 0.76, Math.cos(b) * reach * 0.7, 0.006), at(Math.sin(b) * reach * 0.8, 0.88, Math.cos(b) * reach * 0.8, 0.003)], 4, 5, thornBark)
  }
  // flat pads of leaf in two loose layers, thinner towards the rim
  const pads = high ? 27 : spread < 0.4 ? 7 : 12
  for (let i = 0; i < pads; i++) {
    const share = Math.sqrt((i + 0.4) / pads)
    const a = i * 2.399 + 0.6
    const r = share * 0.86 * spread * (1 + 0.12 * signedNoise(i * 1.7, 3))
    const y = root.y + height * (0.945 - 0.12 * share ** 3 + 0.018 * signedNoise(i * 2.3, 8))
    const wide = spread * (0.33 - 0.09 * share) * (high ? 1 : 1.28)
    leafPad(s, new Vector3(root.x + Math.sin(a) * r, y, root.z + Math.cos(a) * r), wide, height * 0.048, high ? 46 : 5, i % 3 ? thornLeaf : thornShade, random)
  }
}
