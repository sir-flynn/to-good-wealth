import { Matrix4, OctahedronGeometry } from 'three'
import type { Detail } from '../materials/solid'
import * as P from '../sculpt/palette'
import type { Sculptor } from '../sculpt/Sculptor'
import { curtain, flame, rug } from './finishes'
import { bed, chair, diningTable, floorLamp, sofa } from './furniture'
import { boxes, LIVING, UPSTAIRS } from './kit'
import type { Put } from './kit'

const PENDANTS = [
  [0.3, 1.04, -2.95], [0.7, 1.1, -2.95], [1.1, 1.04, -2.95],
  [3.85, 1.04, -3.1], [4.25, 1.04, -3.1], [4.65, 1.04, -3.1],
  [-3.5, 2.3, -2.7], [-1.4, 2.3, -2.7], [0.8, 2.3, -2.7],
]

/** The sitting end of the ground floor, gathered round a long low fire. */
function sittingRoom(put: Put, high: boolean): void {
  put([-2.35, -0.55], [LIVING, LIVING + 0.012], [-3.95, -2.75], rug, { bevel: 0 })
  sofa(put, -2.2, LIVING, -3.75, 1.35)
  put([-1.85, -1.1], [LIVING + 0.03, LIVING + 0.1], [-3.3, -3.02], P.darkStone)
  put([-2.45, -0.45], [LIVING, 1.36], [-4.54, -4.46], P.darkStone, { bevel: 0 })
  put([-2.2, -0.7], [LIVING + 0.12, LIVING + 0.17], [-4.46, -4.45], flame, { bevel: 0 })
  if (!high) return
  for (const x of [-0.72, -2.32]) chair(put, x, LIVING, -3.15, 1)
  put([-1.9, -1.0], [0.84, 1.18], [-4.46, -4.44], P.paleStone, { bevel: 0 })
  put([-1.8, -1.42], [0.9, 1.12], [-4.44, -4.43], P.timberDeck, { bevel: 0 })
  floorLamp(put, -0.58, LIVING, -3.85)
}

function stair(put: Put, high: boolean): void {
  const treads = high ? 10 : 5
  for (let i = 0; i < treads; i++) {
    const x = 0.25 + (i * 1.75) / treads
    const y = LIVING + 0.09 + (i * 0.9) / treads
    put([x, x + 0.19], [y, y + 0.03], [-4.4, -3.95], P.timberDark, { bevel: 0 })
  }
}

/** The wing is the kitchen: an island with stools before a wall of joinery. */
function kitchen(put: Put, high: boolean): void {
  put([3.12, 5.5], [LIVING, LIVING + 0.3], [-4.54, -4.24], P.timberDark, { bevel: 0 })
  put([3.12, 5.5], [LIVING + 0.3, LIVING + 0.33], [-4.54, -4.22], P.paleStone, { bevel: 0 })
  put([4.75, 5.5], [LIVING + 0.33, 1.32], [-4.54, -4.26], P.timberDark, { bevel: 0 })
  put([3.12, 4.7], [1.02, 1.05], [-4.54, -4.36], P.timberDark, { bevel: 0 })
  put([3.16, 4.66], [1.005, 1.02], [-4.42, -4.38], P.lampStrip, { bevel: 0 })
  put([3.55, 4.95], [LIVING, LIVING + 0.29], [-3.28, -2.96], P.darkStone)
  put([3.5, 5.0], [LIVING + 0.29, LIVING + 0.33], [-3.32, -2.88], P.paleStone)
  if (!high) return
  for (let i = 0; i < 4; i++) {
    const x = 3.72 + i * 0.35
    put([x - 0.065, x + 0.065], [LIVING + 0.2, LIVING + 0.235], [-2.8, -2.67], P.upholstery)
    put([x - 0.012, x + 0.012], [LIVING, LIVING + 0.2], [-2.75, -2.72], P.bronze, { bevel: 0 })
  }
  // a bowl and a tall vase catch the light on the island
  put([4.62, 4.78], [LIVING + 0.33, LIVING + 0.38], [-3.15, -3.0], P.timberDeck)
  put([3.66, 3.72], [LIVING + 0.33, LIVING + 0.5], [-3.14, -3.08], P.linen)
}

function bedrooms(put: Put, high: boolean): void {
  for (const [x, width] of [[-3.85, 0.85], [-1.85, 0.85], [0.35, 0.85]]) bed(put, x, UPSTAIRS, -4.2, width, high)
  for (const x of [-2.5, -0.35]) put([x, x + 0.06], [UPSTAIRS, 2.5], [-4.34, -2.2], P.paleStone)
  if (!high) return
  for (const x of [-3.42, -1.42, 0.78]) {
    put([x - 0.62, x + 0.62], [UPSTAIRS, UPSTAIRS + 0.01], [-3.9, -2.75], rug, { bevel: 0 })
    chair(put, x + 0.62, UPSTAIRS, -2.35, 1)
  }
  // curtains drawn back to the ends of each room, in soft folds
  for (const from of [-4.05, -2.72, -2.4, -0.57, -0.25, 1.62]) {
    for (let i = 0; i < 4; i++) {
      const x = from + i * 0.055
      put([x, x + 0.045], [UPSTAIRS, 2.5], [-1.68 - (i % 2) * 0.03, -1.63 - (i % 2) * 0.03], curtain, { bevel: 0 })
    }
  }
}

/** Furniture and lamps, read in silhouette through the glass. */
export function houseInterior(solid: Sculptor, detail: Detail): void {
  const high = detail === 'high'
  const put = boxes(solid, high ? 0.02 : 0)
  sittingRoom(put, high)
  diningTable(put, 0.05, LIVING, -2.95, 1.3, high ? 3 : 1)
  stair(put, high)
  kitchen(put, high)
  bedrooms(put, high)
  for (const [x, y, z] of PENDANTS) {
    solid.add(new OctahedronGeometry(0.05, high ? 1 : 0), P.bulb, new Matrix4().makeTranslation(x, y, z))
  }
}
