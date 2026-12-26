import { Matrix4 } from 'three'
import type { Detail } from '../materials/solid'
import * as P from '../sculpt/palette'
import type { Sculptor } from '../sculpt/Sculptor'
import { cushion, flame, gravel, spillDeck, spillStone, wetStone } from './finishes'
import { diningTable, sofa } from './furniture'
import { boxes, TERRACE } from './kit'
import type { Put } from './kit'

const PAVING = 0.362

/** The stone the house stands on, dark where the lake laps it. */
function plinth(put: Put): void {
  put([-6.6, 6.6], [-0.4, TERRACE], [-5, -1.75], P.terraceStone)
  put([0.9, 6.6], [-0.4, TERRACE], [-1.75, 0], P.terraceStone)
  put([-6.6, -6.2], [-0.4, TERRACE], [-1.75, 0], P.terraceStone)
  // the waterline, a hair proud of the walls
  put([-6.604, 6.604], [-0.1, 0.05], [-5.004, -4.9], wetStone, { bevel: 0 })
  for (const [x0, x1] of [[-6.604, -6.5], [6.5, 6.604]]) put([x0, x1], [-0.1, 0.05], [-5, 0.003], wetStone, { bevel: 0 })
  put([0.9, 6.6], [-0.1, 0.05], [-0.1, 0.003], wetStone, { bevel: 0 })
  // light washing out from under the front edge
  put([0.95, 6.55], [0.2, 0.225], [-0.002, 0.004], P.lampStrip, { bevel: 0 })
}

/** Large slabs with open joints, and a timber deck in the shade. */
function paving(put: Put, high: boolean): void {
  const stone = high ? P.paleStone : spillStone
  for (let i = 0; i < 4; i++) put([1.14 + i * 1.12, 2.2 + i * 1.12], [TERRACE, PAVING], [-1.02, -0.36], stone)
  for (let i = 0; i < 4; i++) put([1.14 + i * 1.12, 2.2 + i * 1.12], [TERRACE, PAVING], [-1.72, -1.06], stone)
  for (let i = 0; i < 5; i++) put([-2.55 + i * 0.72, -1.87 + i * 0.72], [TERRACE, PAVING], [-2.3, -1.92], stone)
  put([-5.5, -3.1], [TERRACE, PAVING], [-4.2, -2.0], high ? P.timberDeck : spillDeck, { bevel: 0 })
}

function lounger(put: Put, x: number): void {
  put([x + 0.02, x + 0.28], [0.36, 0.415], [-1.12, -0.5], P.timberDark, { bevel: 0 })
  put([x, x + 0.3], [0.415, 0.465], [-1.12, -0.45], P.linen)
  const back = new Matrix4().makeRotationX(0.62).setPosition(x + 0.15, 0.46, -1.12)
  put([-0.15, 0.15], [-0.025, 0.025], [-0.34, 0.02], P.linen, { matrix: back })
  put([-0.1, 0.1], [0.025, 0.055], [-0.31, -0.2], cushion, { matrix: back })
}

function sunDeck(put: Put, high: boolean): void {
  for (const x of [1.32, 1.86, 2.76, 3.3]) lounger(put, x)
  // a square parasol shades the pair of tables in the middle
  put([2.44, 2.47], [0.36, 1.12], [-0.9, -0.87], P.bronze, { bevel: 0 })
  put([1.98, 2.93], [1.08, 1.12], [-1.36, -0.41], P.linen)
  if (high) for (const x of [2.28, 2.56]) put([x - 0.07, x + 0.07], [0.36, 0.45], [-0.72, -0.58], P.timberDark)
}

/** A fire table with deep seats, under the edge of the wing roof. */
function fireside(put: Put): void {
  put([4.35, 5.05], [0.36, 0.48], [-0.98, -0.68], P.darkStone)
  put([4.43, 4.97], [0.48, 0.495], [-0.87, -0.79], flame, { bevel: 0 })
  sofa(put, 4.1, PAVING, -1.5, 1.2, 1, P.linen)
  sofa(put, 4.3, PAVING, -0.3, 0.8, -1, P.linen)
}

/** Dinner in the shade of the upper floor, against a wall of timber and water. */
function outdoorDining(put: Put, solid: Sculptor, high: boolean): void {
  diningTable(put, -5.0, PAVING, -2.95, 1.4, high ? 3 : 1)
  put([-5.6, -3.0], [TERRACE, 1.39], [-4.68, -4.6], P.darkStone)
  put([-5.5, -3.1], [TERRACE, TERRACE + 0.16], [-4.6, -4.36], P.bladeStone)
  put([-5.44, -3.16], [TERRACE + 0.16, TERRACE + 0.165], [-4.56, -4.4], gravel, { bevel: 0 })
  put([-5.4, -3.2], [1.3, 1.315], [-4.6, -4.57], P.lampStrip, { bevel: 0 })
  const slats = high ? 18 : 4
  for (let i = 0; i < slats; i++) {
    const x = -5.5 + (i * 2.4) / slats
    boxes(solid, 0)([x, x + 0.05], [0.52, 1.28], [-4.6, -4.56], P.timberDeck)
  }
  for (const x of [-4.7, -4.3, -3.9]) {
    put([x - 0.004, x + 0.004], [1.12, 1.39], [-2.954, -2.946], P.bronze, { bevel: 0 })
    put([x - 0.05, x + 0.05], [1.03, 1.12], [-3, -2.9], P.bulb)
  }
}

/** Everything on the stone terrace that is not water or planting. */
export function houseTerrace(solid: Sculptor, detail: Detail): void {
  const high = detail === 'high'
  const put = boxes(solid, high ? 0.012 : 0)
  plinth(put)
  paving(put, high)
  sunDeck(put, high)
  fireside(put)
  outdoorDining(put, solid, high)
}
