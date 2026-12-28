import { Matrix4, Vector3 } from 'three'
import { mauveCloth, plumCloth } from '../kit/finishes'
import { person } from '../kit/people/person'
import { placed, stand } from '../kit/placing/placed'
import { palm, rosette } from '../kit/plants/garden'
import { rod } from '../kit/shapes/solids'
import { box } from '../sculpt/box'
import type { ModelBuilder } from '../sculpt/model'
import * as P from '../sculpt/palette'
import { seeded } from '../sculpt/random'
import type { Sculptor } from '../sculpt/Sculptor'
import { basin, QUAY, WATER } from './yachtBasin'
import { tender, TENDER_DECK } from './yachtTender'

const METRE = 0.095
const DECK = QUAY + 0.012
/** The front edge of the quay, and the jetty that runs out from it. */
const EDGE = -0.55
const JETTY = { left: -0.42, right: -0.06, end: 1.12 }
const TENDER_X = 0.2

/** A shaded seat with a lit wall behind it, under a thin plaster roof like the house's. */
function shelter(s: Sculptor, bevel: number): void {
  box(s, [-1.32, -0.3], [DECK, 0.62], [-1.33, -1.28], P.bladeStone)
  box(s, [-1.26, -0.36], [DECK, 0.6], [-1.28, -1.27], P.warmWall, { glow: P.WALL_WASH })
  box(s, [-1.38, -0.2], [0.63, 0.67], [-1.38, -0.78], P.plaster, { bevel: bevel / 2 })
  box(s, [-1.34, -0.24], [0.62, 0.63], [-1.34, -0.82], P.warmCeiling)
  for (const x of [-1.31, -0.28]) rod(s, [x, DECK, -0.84], [x, 0.62, -0.84], 0.011, P.bronze)
  box(s, [-1.2, -0.42], [DECK, DECK + 0.075], [-1.24, -1.1], P.linen, { bevel })
}

/** Aqualot's own landing, for while she lies at anchor: a quay, a jetty and the tender that runs guests out to her. */
export const buildAqualotBerth: ModelBuilder = (solid, _glass, detail) => {
  const high = detail === 'high'
  const bevel = high ? 0.012 : 0
  basin(solid, bevel)
  box(solid, [-1.42, 1.42], [0, QUAY], [-1.42, EDGE], P.paleStone, { bevel })
  box(solid, [-1.36, 1.36], [QUAY, DECK], [-1.36, EDGE - 0.06], P.terraceStone)
  shelter(solid, bevel)

  const boards = high ? 14 : 7
  const run = (JETTY.end - EDGE) / boards
  for (let i = 0; i < boards; i++) {
    box(solid, [JETTY.left, JETTY.right], [QUAY - 0.02, DECK], [EDGE + i * run, EDGE + (i + 0.93) * run], P.timberDeck)
  }
  for (const z of [-0.3, 0.15, 0.6, 1.07]) {
    for (const x of [JETTY.left - 0.012, JETTY.right + 0.012]) {
      rod(solid, [x, 0.07, z], [x, DECK + 0.09, z], 0.016, P.timberDark, high ? 6 : 4)
      box(solid, [x - 0.014, x + 0.014], [DECK + 0.09, DECK + 0.115], [z - 0.014, z + 0.014], P.bulb)
    }
  }

  // bow to the open water, close enough alongside to step aboard
  const afloat = new Matrix4().makeRotationY(-Math.PI / 2).setPosition(TENDER_X, WATER, -0.38)
  placed(solid, afloat.scale(new Vector3(METRE, METRE, METRE)), (s) => tender(s, detail))
  const [skipper, guest] = [WATER + TENDER_DECK * METRE, DECK]
  person(solid, detail, { at: [TENDER_X, skipper, -0.38 + 3.3 * METRE], height: 0.165, yaw: -Math.PI / 2, top: P.linen, kind: 1 })
  person(solid, detail, { at: [-0.26, guest, 0.02], height: 0.165, yaw: Math.PI / 2, top: plumCloth, kind: 3 })
  for (const [z, finish] of [[0.12, mauveCloth], [0.18, P.bronze]] as const) box(solid, [-0.31, -0.23], [DECK, DECK + 0.075], [z - 0.02, z + 0.02], finish)

  // her colours fly from the quay, which marks the plot from across the board
  placed(solid, stand([0.62, DECK, -0.95]), (s) => {
    rod(s, [0, 0, 0], [0, 1.25, 0], 0.012, P.hullWhite, high ? 6 : 4)
    box(s, [0.012, 0.4], [0.98, 1.21], [-0.004, 0.004], plumCloth)
    box(s, [0.012, 0.4], [1.07, 1.12], [-0.006, 0.006], P.linen)
    box(s, [-0.018, 0.018], [1.25, 1.285], [-0.018, 0.018], P.bulb)
  })
  palm(solid, new Vector3(1.1, DECK, -1.08), 0.95, high ? 'high' : 'low', seeded(5))
  for (const [x, z] of [[0.95, -0.75], [1.28, -0.72], [-0.08, -1.24]]) rosette(solid, new Vector3(x, DECK, z), 0.1, high ? 14 : 8)
}
