import { box } from '../sculpt/box'
import type { ModelBuilder } from '../sculpt/model'
import * as P from '../sculpt/palette'
import { prism } from '../sculpt/prism'
import type { PlanPoint } from '../sculpt/prism'
import { seeded } from '../sculpt/random'
import { bookPile, bookWing, popUpBook } from './childrensLibrary/bigBooks'
import { DECK, libraryHall } from './childrensLibrary/hall'
import { bear, paintingCorner, stairReaders, undercroft } from './childrensLibrary/play'
import { lantern } from '../kit/dressing/lights'
import { clayCloth, plumCloth, sageCloth, steel } from '../kit/finishes'
import { person } from '../kit/people/person'
import { placed, stand } from '../kit/placing/placed'
import { tree } from '../kit/plants/loose'
import { rod } from '../kit/shapes/solids'

const PLAZA = 0.09
const STAIR_MIDDLE = -0.38
const STEPS = 9
const GOING = 0.068
const RISE = (DECK - PLAZA) / STEPS
const DECK_EDGE: PlanPoint[] = [[-1.28, 0.2], [0.5, 0.36], [1.28, 0.3], [1.4, -0.98], [0.6, -1.4], [-0.86, -1.4], [-1.4, -0.7]]

/** The children's library, Aarhus: a metal slice floating on glass and wide steps, with a new wing made of books. */
export const buildChildrensLibrary: ModelBuilder = (solid, glass, detail) => {
  const high = detail === 'high'
  const random = seeded(19)
  box(solid, [-1.48, 1.48], [0, 0.07], [-1.48, 1.48], P.darkStone, { bevel: 0.012 })
  box(solid, [-1.43, 1.43], [0.06, PLAZA], [-1.43, 1.43], P.paleStone)

  prism(solid, DECK_EDGE, PLAZA, DECK - 0.03, P.bladeStone)
  prism(solid, DECK_EDGE, DECK - 0.03, DECK, P.litPaving)
  for (const i of [2, 3, 4, 5, 6]) undercroft(solid, DECK_EDGE[i], DECK_EDGE[(i + 1) % DECK_EDGE.length], PLAZA + 0.01, 0.2, detail)

  // the wide steps fan out as they come down to the harbour, and are mostly used for sitting on
  for (let i = 0; i < STEPS; i++) {
    const y = DECK - i * RISE
    const spread = 0.62 + i * 0.024
    const front = 0.36 + i * GOING
    prism(solid, [[STAIR_MIDDLE - spread, 0.15], [STAIR_MIDDLE + spread, 0.15], [STAIR_MIDDLE + spread, front + 0.02], [STAIR_MIDDLE - spread, front - 0.03]],
      PLAZA, y, i % 2 ? P.paleStone : P.plaster)
  }
  placed(solid, stand([STAIR_MIDDLE, DECK, 0.36]), (p) => stairReaders(p, detail, RISE, GOING))
  for (const side of [-1, 1]) {
    const top = STAIR_MIDDLE + side * 0.62
    const foot = STAIR_MIDDLE + side * 0.82
    rod(solid, [top, DECK + 0.1, 0.34], [foot, PLAZA + 0.11, 0.93], 0.006, steel)
    for (const t of [0, 0.5, 1]) {
      const [x, y, z] = [top + (foot - top) * t, DECK + (PLAZA - DECK) * t, 0.34 + 0.59 * t]
      rod(solid, [x, y, z], [x, y + 0.105, z], 0.005, steel)
    }
  }

  libraryHall(solid, glass, detail)
  placed(solid, stand([0.48, PLAZA, 0.84]), (p) => bookWing(p, detail))

  placed(solid, stand([0.05, PLAZA, 1.2], { yaw: 0.12 }), (p) => popUpBook(p, detail))
  placed(solid, stand([1.2, PLAZA, 1.14], { yaw: 0.1, scale: 1.05 }), (p) => bear(p, detail))
  placed(solid, stand([-0.92, PLAZA, 1.2]), (p) => paintingCorner(p, detail))
  bookPile(solid, [0.6, PLAZA, 1.3], 0.3)
  person(solid, detail, { at: [0.6, PLAZA + 0.094, 1.3], height: 0.125, yaw: 0.3, top: sageCloth, kind: 4, sitting: true, reaching: true })
  person(solid, detail, { at: [0.94, PLAZA, 1.24], height: 0.125, yaw: 1.3, top: clayCloth, kind: 1, reaching: true })
  person(solid, detail, { at: [0.78, PLAZA, 1.0], height: 0.18, yaw: 0.2, top: plumCloth, kind: 3 })
  person(solid, detail, { at: [0.7, PLAZA, 1.02], height: 0.12, yaw: 0.1, top: P.linen, kind: 3 })

  if (high) person(solid, detail, { at: [0.52, DECK, 0.24], height: 0.17, yaw: 0.6, top: P.upholstery, kind: 2 })
  tree(solid, [-1.24, PLAZA, 0.6], 0.5, detail, random)
  tree(solid, [-1.22, PLAZA, -1.2], 0.46, detail, random)
  for (const x of [-0.42, 0.44]) lantern(solid, [x, PLAZA, 1.38], 0.15)
}
