import type { Matrix4 } from 'three'
import type { Finish } from '../../sculpt/finish'
import type { Sculptor } from '../../sculpt/Sculptor'
import { place } from '../../kit/placing/place'
import { placed } from '../../kit/placing/placed'
import { slab } from '../../kit/shapes/slab'
import { squared, turned } from '../../kit/turned/crisp'
import type { Profile } from '../../kit/turned/crisp'
import { gilded } from './finishes'

/** The bell of a stupa for a bell radius of 1: moulded rings, shoulder, a ringed cone and its bud. */
const BELL: Profile = [
  [1.3, 0], [1.3, 0.14], [1.18, 0.18], [1.18, 0.3], [1.06, 0.34], [1.02, 0.5], [0.94, 0.9], [0.84, 1.2], [0.62, 1.46], [0.5, 1.54],
  [0.52, 1.62], [0.43, 1.66], [0.44, 1.78], [0.35, 1.82], [0.36, 1.94], [0.28, 1.98], [0.28, 2.1], [0.2, 2.14], [0.24, 2.3], [0.12, 2.5],
]
const PLAIN_BELL: Profile = [[1.3, 0], [1.18, 0.3], [1, 0.5], [0.84, 1.2], [0.5, 1.54], [0.12, 2.5]]
/** The hti, the metal parasol on the very top. */
const HTI: Profile = [[0.12, 2.5], [0.24, 2.52], [0.13, 2.68], [0.15, 2.7], [0.06, 2.85], [0, 3.15]]

/** A solid bell with its spire, as crowns a stupa or stands alone in the fields. */
export function bell(s: Sculptor, radius: number, y: number, sides: number, finish: Finish, matrix?: Matrix4): void {
  const sized = (profile: Profile): Profile => profile.map(([r, h]) => [r * radius, y + h * radius])
  turned(s, sized(sides > 9 ? BELL : PLAIN_BELL), sides, finish, { matrix })
  turned(s, sized(sides > 9 ? HTI : [HTI[0], HTI[1], HTI[5]]), Math.min(sides, 8), gilded, { matrix })
}

/** A corner spire: a square foot, a small bell and a tapering point. */
export function finial(s: Sculptor, x: number, y: number, z: number, height: number, high: boolean, finish: Finish): void {
  const h = height
  const matrix = place(x, y, z)
  squared(s, [[h * 0.2, 0], [h * 0.2, h * 0.22]], finish, matrix)
  const cone: Profile = [[h * 0.21, h * 0.22], [h * 0.19, h * 0.36], [h * 0.12, h * 0.48], [h * 0.05, h * 0.75], [0, h]]
  turned(s, high ? cone : [cone[0], cone[2], cone[4]], high ? 7 : 4, finish, { matrix })
}

/** A stupa on five square terraces with a steep stair up the middle of every side, like the Shwesandaw. */
export function terracedStupa(s: Sculptor, half: number, high: boolean, finish: Finish, crown: Finish): void {
  const tiers = 5
  const rise = half * 0.2
  const top = half * 0.44
  const at = (i: number) => half - ((half - top) * i) / tiers
  const profile = Array.from({ length: tiers }, (_, i) => {
    const [r, y] = [at(i), i * rise]
    const lip = r + rise * 0.1
    return [[lip, y], [lip, y + rise * 0.14], [r, y + rise * 0.18], [r, y + rise * 0.8], [lip, y + rise * 0.84], [lip, y + rise]] as const
  }).flat()
  const plain = Array.from({ length: tiers }, (_, i) => [[at(i), i * rise], [at(i), (i + 1) * rise]] as const).flat()
  const height = tiers * rise
  squared(s, [...(high ? profile : plain), [0, height]], finish)

  const steps = high ? 16 : 8
  const run = half * 1.1 - top
  for (let side = 0; side < 4; side++) {
    placed(s, place(0, 0, 0, (side * Math.PI) / 2), (stair) => {
      const quarter = place(0, 0, 0, -Math.PI / 2)
      const treads = Array.from({ length: steps }, (_, i) => {
        const z = half * 1.1 - (run * i) / steps
        return [[z, (height * i) / steps], [z, (height * (i + 1)) / steps]] as const
      }).flat()
      const width = half * 0.11
      slab(stair, [[top * 0.8, 0], ...treads, [top * 0.8, height]], [-width, width], finish, quarter)
      for (const x of [-width * 1.4, width]) {
        slab(stair, [[half * 1.13, 0], [half * 1.13, rise * 0.3], [top * 1.03, height * 1.03], [top * 0.8, height * 1.03], [top * 0.8, 0]], [x, x + width * 0.4], finish, quarter)
      }
    })
  }
  for (let i = 0; i < tiers; i++) {
    const r = at(i) - rise * 0.32
    for (const x of [-r, r]) for (const z of [-r, r]) if (high || i % 2 === 0) finial(s, x, (i + 1) * rise, z, rise * 0.95, high, finish)
  }
  turned(s, [[top * 0.92, height], [top * 0.92, height + rise * 0.3], [top * 0.8, height + rise * 0.36], [top * 0.8, height + rise * 0.6], [0, height + rise * 0.6]], 8, crown, { facets: true })
  bell(s, top * 0.58, height + rise * 0.6, high ? 20 : 9, crown)
}
