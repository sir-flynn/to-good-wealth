import { turned, type Profile } from '../kit/turned/crisp'
import type { Detail } from '../materials/solid'
import { box } from '../sculpt/box'
import type { Span } from '../sculpt/box'
import type { Sculptor } from '../sculpt/Sculptor'
import { at } from '../kit/placing/at'
import { curvedPanel } from './curved'
import { cap, door, drum, engraved, foot, joint, sheet, sheetEdge, slot, step, surround } from './finishes'

/** How far the drum is from its middle to its face, and the height of the steps it stands on. */
const DRUM = 0.215
const TOP_STEP = 0.13

const STEPS: Profile = [[0.46, -0.24], [0.46, 0.052], [0.45, 0.062], [0.385, 0.062], [0.385, 0.12], [0.375, TOP_STEP], [0, TOP_STEP]]
const FOOT: Profile = [[0.262, TOP_STEP], [0.262, 0.23], [0.254, 0.24], [0.232, 0.25], [DRUM, 0.27]]
const SHAFT: Profile = [[DRUM, 0.27], [DRUM, 0.925]]
/** A moulding under the eaves, then a broad lip and a low dome in three soft steps, as the oldest letter boxes have. */
const CAP: Profile = [
  [DRUM, 0.925], [0.232, 0.935], [0.232, 0.962], [0.276, 0.985], [0.276, 1.018], [0.264, 1.03], [0.228, 1.038],
  [0.2, 1.076], [0.142, 1.104], [0.068, 1.117], [0.06, 1.132], [0, 1.14],
]
const DENTILS = 30
/** Enough that a line of writing bends as closely as the sheet does and never sinks into it. */
const LINE_STEPS = 4

const DOOR = { y: [0.3, 0.735] as Span, arc: 0.68 }
const OPENING = { y: [0.79, 0.832] as Span, arc: 0.44 }
const FRAME = { y: [0.752, 0.868] as Span, arc: 0.58, face: DRUM + 0.026 }

/** The mouth of the box, with its light behind four pieces of stone and a hood to keep the rain out. */
function mouth(s: Sculptor, steps: number): void {
  const put = (y: Span, arc: Span, back: number, front: number, finish = surround) => curvedPanel(s, { depth: [back, front], y, arc, steps, finish })
  const [bottom, top] = OPENING.y
  put([bottom - 0.004, top + 0.004], [-OPENING.arc - 0.01, OPENING.arc + 0.01], DRUM - 0.01, DRUM + 0.003, slot)
  put([FRAME.y[0], bottom], [-FRAME.arc, FRAME.arc], DRUM - 0.01, FRAME.face)
  put([top, FRAME.y[1]], [-FRAME.arc, FRAME.arc], DRUM - 0.01, FRAME.face)
  for (const side of [-1, 1]) {
    const [near, far] = [OPENING.arc * side, FRAME.arc * side]
    curvedPanel(s, { depth: [DRUM - 0.01, FRAME.face], y: OPENING.y, arc: side < 0 ? [far, near] : [near, far], steps: 1, finish: surround })
  }
  put([top + 0.008, top + 0.022], [-OPENING.arc - 0.05, OPENING.arc + 0.05], FRAME.face - 0.01, FRAME.face + 0.022, cap)
}

/** Set a little proud of the drum, with two hinges, a keyhole and, where the drum is round enough to show it, a dark joint. */
function entry(s: Sculptor, steps: number, jointed: boolean): void {
  const { y: [low, high], arc } = DOOR
  if (jointed) curvedPanel(s, { depth: [DRUM - 0.005, DRUM + 0.0015], y: [low - 0.007, high + 0.007], arc: [-arc - 0.03, arc + 0.03], steps, finish: joint })
  curvedPanel(s, { depth: [DRUM - 0.005, DRUM + 0.01], y: [low, high], arc: [-arc, arc], steps, finish: door })
  for (const y of [low + 0.05, high - 0.09]) curvedPanel(s, { depth: [DRUM, DRUM + 0.018], y: [y, y + 0.04], arc: [arc - 0.02, arc + 0.07], steps: 1, finish: foot })
  curvedPanel(s, { depth: [DRUM, DRUM + 0.015], y: [0.51, 0.545], arc: [-arc + 0.05, -arc + 0.12], steps: 1, finish: foot })
}

/** What you owe, what for and by when: one bronze sheet with a raised edge, and a line for each under its heading. */
function bill(s: Sculptor, steps: number): void {
  const [face, edge] = [DRUM + 0.019, DRUM + 0.025]
  const [low, high] = [0.375, 0.71]
  const arc = 0.5
  const put = (y: Span, over: Span, front: number, across: number, finish = sheet) =>
    curvedPanel(s, { depth: [DRUM + 0.005, front], y, arc: over, steps: across, finish })
  put([low, high], [-arc, arc], face, steps)
  put([low, low + 0.012], [-arc, arc], edge, steps, sheetEdge)
  put([high - 0.012, high], [-arc, arc], edge, steps, sheetEdge)
  put([low + 0.012, high - 0.012], [-arc, -arc + 0.05], edge, 1, sheetEdge)
  put([low + 0.012, high - 0.012], [arc - 0.05, arc], edge, 1, sheetEdge)
  const line = (y: number, tall: number, to: number) => put([y, y + tall], [-0.36, to], face + 0.002, LINE_STEPS, engraved)
  line(0.63, 0.036, 0.04)
  line(0.555, 0.02, 0.36)
  line(0.5, 0.02, 0.2)
  line(0.445, 0.02, 0.3)
}

/** A stone pillar box with its mouth lit, standing in the water of the court, for the bill anybody can read. */
export function buildPlainBill(s: Sculptor, _glass: Sculptor, detail: Detail): void {
  const high = detail === 'high'
  const sides = high ? 36 : 16
  turned(s, STEPS, sides, step)
  turned(s, FOOT, sides, foot)
  turned(s, SHAFT, sides, drum)
  turned(s, CAP, sides, cap)
  entry(s, high ? 6 : 3, high)
  mouth(s, high ? 8 : 4)
  bill(s, high ? 8 : 4)
  if (!high) return
  for (let i = 0; i < DENTILS; i++) box(s, [-0.013, 0.013], [0.958, 0.984], [0.225, 0.262], cap, { matrix: at(0, 0, 0, 1, { yaw: (i / DENTILS) * Math.PI * 2 }) })
}
