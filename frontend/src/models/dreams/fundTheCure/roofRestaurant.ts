import type { Detail } from '../../materials/solid'
import { box } from '../../sculpt/box'
import * as P from '../../sculpt/palette'
import type { Sculptor } from '../../sculpt/Sculptor'
import { clayCloth, ochreCloth, paper, plumCloth, slateBlue } from '../../kit/finishes'
import { person } from '../../kit/people/person'
import { drum, rod } from '../../kit/shapes/solids'
import { ROOF } from './labs'

const DECK = ROOF + 0.034

/** The restaurant on the roof, where half the good ideas are said to have happened. */
export function roofRestaurant(s: Sculptor, detail: Detail): void {
  const high = detail === 'high'
  const [x0, x1, z0, z1] = [-0.9, -0.36, 0.0, 0.42]
  box(s, [x0, x1], [ROOF + 0.02, DECK], [z0, z1], P.timberDeck)
  for (const [x, z] of [[-0.75, 0.13], [-0.5, 0.11], [-0.76, 0.33], [-0.5, 0.31]]) {
    drum(s, [x, DECK, z], 0.006, 0.006, 0.16, 5, P.bronze)
    drum(s, [x, DECK + 0.055, z], 0.042, 0.042, 0.006, high ? 10 : 6, P.linen)
    drum(s, [x, DECK + 0.13, z], 0.088, 0.004, 0.04, 8, z < 0.2 ? plumCloth : clayCloth)
  }
  const diners = high ? 4 : 1
  for (let i = 0; i < diners; i++) {
    const [x, z] = [[-0.66, 0.15], [-0.41, 0.12], [-0.67, 0.35], [-0.59, 0.3]][i]
    person(s, detail, { at: [x, DECK, z], height: 0.13, yaw: i === 3 ? 1.5 : -1.5, top: [ochreCloth, paper, slateBlue, plumCloth][i], kind: i + 1, reaching: true })
  }
  // a rail round the open edges
  for (const y of [0.035, 0.065]) {
    rod(s, [x0, DECK + y, z1], [x1, DECK + y, z1], 0.003, P.bronze, 3)
    rod(s, [x0, DECK + y, z0], [x0, DECK + y, z1], 0.003, P.bronze, 3)
  }
  for (const x of [x0, -0.72, -0.54, x1]) rod(s, [x, DECK, z1], [x, DECK + 0.068, z1], 0.004, P.bronze, 3)
}
