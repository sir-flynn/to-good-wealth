import { iron, litWindow, plumCloth } from '../kit/finishes'
import { at } from '../kit/placing/at'
import { turned, type Profile } from '../kit/turned/crisp'
import type { Detail } from '../materials/solid'
import { finish, PATTERN } from '../sculpt/finish'
import type { Sculptor } from '../sculpt/Sculptor'

/** The boards somebody would stand on, just above the paving beside them. */
const BOARDS = 0.3
const MOUTH = 0.76
const LEAN = 0.5

const timber = finish('#9b7462', 0.7, { pattern: PATTERN.timber })
/** The one thing on it that has to be seen from across the board, so it is lit from inside. */
const head = finish('#ffd7a6', 0.5, { glow: 3.2 })

const DRUM: Profile = [[0.31, -0.3], [0.31, 0.2]]
const FOOTLIGHTS: Profile = [[0.3, 0.2], [0.3, 0.226]]
const TOP: Profile = [[0.318, 0.226], [0.318, BOARDS - 0.008], [0.31, BOARDS], [0, BOARDS]]
const STAND: Profile = [[0.1, BOARDS], [0.1, BOARDS + 0.014], [0.017, BOARDS + 0.03], [0.017, MOUTH - 0.05]]
const COLLAR: Profile = [[0, -0.085], [0.032, -0.08], [0.046, 0], [0.08, 0.008], [0.08, 0.026], [0.068, 0.026]]
const HEAD: Profile = [[0.068, 0.026], [0.077, 0.062], [0.074, 0.105], [0.054, 0.142], [0.025, 0.161], [0, 0.164]]

/** A small round stage and a microphone, which leans towards whoever stands at +z. Origin at the water's surface. */
export function buildRostrum(s: Sculptor, _glass: Sculptor, detail: Detail): void {
  const high = detail === 'high'
  const [round, thin] = high ? [40, 12] : [20, 7]
  turned(s, DRUM, round, plumCloth)
  turned(s, FOOTLIGHTS, round, litWindow)
  turned(s, TOP, round, timber)
  turned(s, STAND, thin, iron)
  const tilted = at(0, MOUTH, 0, 1, { pitch: LEAN })
  turned(s, COLLAR, thin, iron, { matrix: tilted })
  turned(s, HEAD, thin, head, { matrix: tilted, smooth: true })
}
