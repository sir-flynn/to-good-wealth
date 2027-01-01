import type { Detail } from '../materials/solid'
import * as P from '../sculpt/palette'
import type { Sculptor } from '../sculpt/Sculptor'
import { spillDeck, spillStone, wetStone } from './finishes'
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
  // the wall that shelters the table outside
  put([-5.6, -3.0], [TERRACE, 1.39], [-4.68, -4.6], P.darkStone)
  put([-5.5, -3.1], [TERRACE, PAVING], [-4.2, -2.0], high ? P.timberDeck : spillDeck, { bevel: 0 })
}

/** The stone and the boards of the terrace. What stands on them is in rooms/outdoors.ts. */
export function houseTerrace(solid: Sculptor, detail: Detail): void {
  const high = detail === 'high'
  const put = boxes(solid, high ? 0.012 : 0)
  plinth(put)
  paving(put, high)
}
