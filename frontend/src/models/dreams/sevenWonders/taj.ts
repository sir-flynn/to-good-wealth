import { box } from '../../sculpt/box'
import type { Span } from '../../sculpt/box'
import type { Finish } from '../../sculpt/finish'
import * as P from '../../sculpt/palette'
import { prism } from '../../sculpt/prism'
import type { PlanPoint } from '../../sculpt/prism'
import type { Sculptor } from '../../sculpt/Sculptor'
import { place } from '../../kit/placing/place'
import { placed } from '../../kit/placing/placed'
import { arch, pane } from '../../kit/shapes/slab'
import { turned } from '../../kit/turned/crisp'
import type { Profile } from '../../kit/turned/crisp'
import { forest, litOpening, marble } from './finishes'

const PLINTH = 0.33
const FLOOR = 0.055
const TOMB = 0.2
const ROOF = 0.225

/** An onion dome on a drum, for a radius of 1: the drum's foot stands at 0. */
const ONION: Profile = [
  [0.86, 0], [0.86, 0.75], [0.94, 0.8], [1, 1.02], [1.02, 1.24], [0.96, 1.5], [0.8, 1.76], [0.54, 2], [0.28, 2.17], [0.1, 2.3], [0.06, 2.42], [0.09, 2.5], [0.03, 2.6], [0, 2.86],
]
/** The outline that is left when only the turning points are kept, for small domes on slower devices. */
const PLAIN: Profile = [[0.86, 0], [0.9, 0.78], [1.02, 1.24], [0.8, 1.76], [0.28, 2.17], [0, 2.7]]
const onion = (r: number, y: number, outline = ONION): Profile => outline.map(([radius, height]) => [radius * r, y + height * r])

/** The Taj Mahal: a chamfered marble cube under an onion dome, four minarets at the corners of its plinth, gardens before it. */
export function taj(s: Sculptor, high: boolean): void {
  const put = (x: Span, y: Span, z: Span, material: Finish, bevel = high ? 0.004 : 0) => box(s, x, y, z, material, { bevel })
  const around = high ? 18 : 8
  put([-PLINTH, PLINTH], [0, FLOOR], [-PLINTH, PLINTH], marble)

  const cut = 0.055
  const plan: PlanPoint[] = [
    [-TOMB + cut, -TOMB], [TOMB - cut, -TOMB], [TOMB, -TOMB + cut], [TOMB, TOMB - cut], [TOMB - cut, TOMB], [-TOMB + cut, TOMB], [-TOMB, TOMB - cut], [-TOMB, -TOMB + cut],
  ]
  prism(s, plan, FLOOR, ROOF, marble)
  prism(s, plan.map(([x, z]): PlanPoint => [x * 1.02, z * 1.02]), ROOF, ROOF + 0.01, marble)
  const steps = high ? 8 : 4
  for (let side = 0; side < 4; side++) {
    placed(s, place(0, 0, 0, (side * Math.PI) / 2), (face) => {
      box(face, [-0.066, 0.066], [FLOOR, ROOF + 0.045], [TOMB - 0.05, TOMB + 0.012], marble, { bevel: high ? 0.003 : 0 })
      pane(face, arch(0, FLOOR, 0.082, 0.155, steps, 1.3), TOMB + 0.015, litOpening)
      for (const x of [-0.104, 0.104]) {
        for (const y of [FLOOR + 0.008, FLOOR + 0.088]) pane(face, arch(x, y, 0.04, 0.066, steps, 1.3), TOMB + 0.003, litOpening)
      }
      for (const y of [FLOOR + 0.008, FLOOR + 0.088]) {
        pane(face, arch(0, y, 0.04, 0.066, steps, 1.3), 0.003, litOpening, place(TOMB - cut / 2, 0, TOMB - cut / 2, Math.PI / 4))
      }
    })
  }

  turned(s, onion(0.093, ROOF + 0.005), around, marble, { smooth: true })
  turned(s, [[0.004, 0.485], [0.003, 0.53]], 5, P.bronze)
  for (const x of [-0.118, 0.118]) {
    for (const z of [-0.118, 0.118]) turned(s, onion(0.036, ROOF + 0.01, high ? ONION : PLAIN), high ? 9 : 4, marble, { matrix: place(x, 0, z), smooth: true })
  }
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      const r = 0.019
      const balcony = (y: number): Profile => (high ? [[r * 1.5, y], [r * 1.5, y + 0.007]] : [])
      turned(s, [
        [r * 1.3, FLOOR], [r, FLOOR + 0.012], [r * 0.95, 0.15], ...balcony(0.15), [r * 0.9, 0.157], [r * 0.82, 0.24], ...balcony(0.24), [r * 0.8, 0.247],
        [r * 0.72, 0.325], ...balcony(0.325), [r * 0.62, 0.332], [r * 0.62, 0.352], [r * 0.95, 0.356], [r * 0.7, 0.374], [0, 0.392],
      ], high ? 9 : 4, marble, { matrix: place(x * (PLINTH - 0.03), 0, z * (PLINTH - 0.03)) })
    }
  }

  // the long pool and its cypresses
  put([-0.05, 0.05], [0, 0.012], [PLINTH, PLINTH + 0.26], P.paleStone)
  put([-0.034, 0.034], [0.006, 0.0145], [PLINTH + 0.015, PLINTH + 0.245], P.poolWater, 0)
  for (let i = 0; i < (high ? 4 : 2); i++) {
    for (const x of [-0.085, 0.085]) {
      turned(s, [[0.012, 0.004], [0.017, 0.02], [0.012, 0.055], [0, 0.085]], 5, forest, { matrix: place(x, 0, PLINTH + 0.04 + i * 0.062), smooth: true })
    }
  }
}
