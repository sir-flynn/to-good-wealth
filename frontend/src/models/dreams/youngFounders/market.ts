import type { Detail } from '../../materials/solid'
import { box } from '../../sculpt/box'
import type { Finish } from '../../sculpt/finish'
import * as P from '../../sculpt/palette'
import type { Sculptor } from '../../sculpt/Sculptor'
import { clayCloth, CLOTHS, iron, leafLight, mauveCloth, ochreCloth, paper, plumCloth, sageCloth, slateBlue, straw } from '../../kit/finishes'
import { person } from '../../kit/people/person'
import { panel } from '../../kit/placing/panel'
import { placed, stand } from '../../kit/placing/placed'
import { extrude, pitched } from '../../kit/shapes/extrude'
import { ball, drum } from '../../kit/shapes/solids'
import type { Point } from '../../kit/shapes/solids'

export type Goods = 'bread' | 'honey' | 'plants' | 'prints' | 'candles'

const [WIDE, DEEP] = [0.23, 0.13]
const COUNTER = 0.1

function goods(s: Sculptor, kind: Goods, high: boolean): void {
  const columns = high ? 6 : 3
  for (let i = 0; i < columns; i++) {
    for (const row of [0, 1]) {
      const at: Point = [-0.17 + (i * 0.34) / (columns - 1), COUNTER + 0.03 + (1 - row) * 0.022, 0.05 + row * 0.055]
      const [x, y, z] = at
      if (kind === 'bread') ball(s, [x, y + 0.008, z], [0.024, 0.014, 0.017], high ? 1 : 0, straw)
      else if (kind === 'honey') drum(s, at, 0.014, 0.014, 0.03, high ? 8 : 5, row ? ochreCloth : P.lampStrip)
      else if (kind === 'candles') drum(s, at, 0.011, 0.011, 0.024 + (i % 3) * 0.008, high ? 7 : 4, i % 2 ? P.linen : mauveCloth)
      else if (kind === 'prints') {
        box(s, [x - 0.022, x + 0.022], [y, y + 0.045], [z, z + 0.004], paper)
        box(s, [x - 0.016, x + 0.016], [y + 0.008, y + 0.037], [z + 0.003, z + 0.006], CLOTHS[(i + row * 2) % 6])
      } else {
        drum(s, at, 0.012, 0.017, 0.018, 6, clayCloth)
        ball(s, [x, y + 0.032, z], 0.021, high ? 1 : 0, leafLight)
      }
    }
  }
}

/** A striped market stall facing +z, its goods stepped towards the customer. */
export function stall(s: Sculptor, detail: Detail, at: Point, yaw: number, kind: Goods, cloth: Finish, seller: number): void {
  const high = detail === 'high'
  placed(s, stand(at, { yaw }), (p) => {
    for (const x of [-WIDE, WIDE]) for (const z of [-DEEP, DEEP]) box(p, [x - 0.006, x + 0.006], [0, 0.29], [z - 0.006, z + 0.006], P.timberDark)
    box(p, [-WIDE, WIDE], [COUNTER, COUNTER + 0.012], [0, DEEP + 0.02], P.timberDeck)
    box(p, [-WIDE + 0.01, WIDE - 0.01], [COUNTER + 0.012, COUNTER + 0.034], [0.02, 0.078], P.timberDark)
    box(p, [-WIDE, WIDE], [0.012, COUNTER], [DEEP + 0.008, DEEP + 0.014], cloth)
    const stripes = high ? 9 : 5
    const width = (WIDE * 2 + 0.05) / stripes
    for (let i = 0; i < stripes; i++) {
      const x = -WIDE - 0.025 + i * width
      const material = i % 2 ? P.linen : cloth
      extrude(p, pitched(0, DEEP + 0.035, 0.285, 0.375, 0.008), 'x', [x, x + width], material)
      for (const z of [-1, 1]) panel(p, [x + 0.002, x + width - 0.002], [0.255, 0.287], z * (DEEP + 0.034), material)
    }
    box(p, [-0.12, 0.12], [0.272, 0.28], [-0.006, 0.006], P.bulb)
    goods(p, kind, high)
    person(p, detail, { at: [-0.05, 0, -0.05], height: 0.165, top: CLOTHS[seller % 6], kind: seller, reaching: true })
    box(p, [0.1, 0.17], [0, 0.05], [-0.1, -0.04], P.timberDark)
  })
}

export const STALLS: [Point, number, Goods, Finish][] = [
  [[-1.12, 0.09, 0.02], 0.95, 'bread', plumCloth],
  [[-1.12, 0.09, 0.62], 1.35, 'honey', ochreCloth],
  [[1.12, 0.09, 0.02], -0.95, 'prints', slateBlue],
  [[1.12, 0.09, 0.62], -1.35, 'plants', sageCloth],
  [[-0.68, 0.09, 1.16], 0.3, 'candles', clayCloth],
]

/** Friday: seven stools in a half ring, a flip chart, and the person who has done it before. */
export function visitorsTalk(s: Sculptor, detail: Detail): void {
  const high = detail === 'high'
  const pupils = high ? 7 : 5
  for (let i = 0; i < pupils; i++) {
    const angle = Math.PI * (0.62 + (i / (pupils - 1)) * 0.76)
    const [x, z] = [Math.sin(angle) * 0.27, -Math.cos(angle) * 0.27]
    drum(s, [x, 0, z], 0.026, 0.026, 0.05, high ? 8 : 5, P.timberDeck)
    person(s, detail, { at: [x, 0.05, z], height: 0.145, yaw: Math.atan2(-x, -z), top: CLOTHS[(i * 5 + 1) % 6], kind: i + 3, sitting: true })
  }
  person(s, detail, { at: [0.02, 0, -0.06], height: 0.185, top: plumCloth, kind: 1, reaching: true })
  for (const x of [-0.17, -0.07]) box(s, [x - 0.004, x + 0.004], [0, 0.2], [-0.124, -0.116], iron)
  box(s, [-0.19, -0.05], [0.08, 0.21], [-0.116, -0.108], paper)
  for (const [i, tall] of [0.03, 0.05, 0.08].entries()) box(s, [-0.17 + i * 0.036, -0.145 + i * 0.036], [0.095, 0.095 + tall], [-0.109, -0.105], CLOTHS[i])
}
