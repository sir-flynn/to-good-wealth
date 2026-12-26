import { Vector3 } from 'three'
import { leaf } from '../../sculpt/organic'
import type { Random } from '../../sculpt/random'
import type { Sculptor } from '../../sculpt/Sculptor'
import { tube } from '../../kit/shapes/tube'
import type { Station, TubeSkin } from '../../kit/shapes/tube'
import { mapleBark, mapleLeaf, moss, mossDeep, mossPale } from './finishes'

/** Clubmoss hanging in ragged curtains from the underside of a limb. */
function curtain(s: Sculptor, bough: TubeSkin, strands: number, drop: number, random: Random): void {
  for (let i = 0; i < strands; i++) {
    const t = 0.18 + (0.78 * (i + random() * 0.8)) / strands
    const root = bough.at(t, 0.72 + 0.1 * random(), -0.002)
    const tip = root.clone().add(new Vector3((random() - 0.5) * 0.02, -drop * (0.45 + 0.8 * random() * Math.sin(Math.PI * Math.min(1, t))), (random() - 0.5) * 0.02))
    leaf(s, root, tip, drop * 0.34, i % 3 === 0 ? mossPale : i % 3 === 1 ? moss : mossDeep)
  }
}

/** A bigleaf maple: leaning mossed trunk, long level limbs reaching towards `lean`, thin leaves above and moss below. */
export function maple(s: Sculptor, root: Vector3, height: number, lean: number, high: boolean, random: Random): void {
  const h = height
  const at = (r: number, y: number, a: number, girth: number): Station => [root.x + Math.sin(a) * r * h, root.y + y * h, root.z + Math.cos(a) * r * h, girth * h]
  const sides = high ? 9 : 6
  tube(s, [at(0, -0.03, 0, 0.1), at(0.02, 0.08, lean, 0.058), at(0.07, 0.3, lean, 0.046), at(0.1, 0.5, lean, 0.042)], high ? 9 : 5, sides, moss, 0)
  const limbs = [
    { a: lean, reach: 0.72, rise: 0.8, girth: 0.034 }, { a: lean + 1.25, reach: 0.5, rise: 0.95, girth: 0.028 },
    { a: lean - 1.15, reach: 0.55, rise: 0.88, girth: 0.029 }, { a: lean + 2.9, reach: 0.26, rise: 0.92, girth: 0.024 },
  ]
  for (const [i, { a, reach, rise, girth }] of limbs.entries()) {
    const main = tube(s, [at(0.09, 0.44, lean, girth * 1.15), at(0.1 + reach * 0.25, 0.66, a, girth), at(reach * 0.68, rise, a + 0.08, girth * 0.72), at(reach, rise + 0.07, a - 0.12, girth * 0.3)],
      high ? 9 : 5, high ? 7 : 5, i % 2 ? mossDeep : moss)
    curtain(s, main, high ? 26 : 8, h * 0.19, random)
    const end = main.at(1, 0.25, 0)
    const mid = main.at(0.62, 0.25, 0)
    const twigs = [mid, end].map((from, k) => {
      const b = a + (k ? 0.5 : -0.9)
      const to = from.clone().add(new Vector3(Math.sin(b), 0.75, Math.cos(b)).multiplyScalar(h * 0.17))
      tube(s, [[from.x, from.y - 0.004, from.z, girth * h * 0.4], [(from.x + to.x) / 2, from.y + (to.y - from.y) * 0.4, (from.z + to.z) / 2, girth * h * 0.3], [to.x, to.y, to.z, 0.002]], 2, 4, mapleBark)
      return to
    })
    // broad thin leaves held flat, in open layers
    for (const centre of [...twigs, end, mid.clone().setY(mid.y + h * 0.07)]) {
      const count = high ? 26 : 6
      for (let k = 0; k < count; k++) {
        const [turn, r] = [random() * Math.PI * 2, Math.sqrt(random()) * h * 0.15]
        const from = centre.clone().add(new Vector3(Math.sin(turn) * r, (random() - 0.35) * h * 0.075, Math.cos(turn) * r))
        const spin = random() * Math.PI * 2
        const size = h * (high ? 0.078 : 0.135)
        leaf(s, from, from.clone().add(new Vector3(Math.sin(spin) * size, -size * (0.1 + 0.4 * random()), Math.cos(spin) * size)), size * 0.85, k % 4 ? mapleLeaf : mossPale)
      }
    }
  }
}
