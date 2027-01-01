import type { Layout } from '../../../ui/useLayout'
import { type Insets, NO_INSETS } from '../framing'
import type { Screen } from '.'

const TABLET = 768
const THIN = 110

/** What the table has said that it covers, if it is there yet. */
export type Cover = Insets | null

/** So little of the board is showing that a label over a piece would be cut off by the panel, or hide the piece. */
export const tooThinForLabels = (width: number, height: number, cover: Cover) =>
  width < TABLET && height > width && cover !== null && height - cover.bottom < THIN

/** The race and the way back from the wide view, below the bar at the top of a phone held upright. The board may run on under them, but the whole bay may not. */
const LINES = 100

/** The most that is left of the sheet on a phone held upright while the whole bay is in view: how to unfold it, the way to a dream, and the bar. */
const FOLDED = 200

/** What is clear for the whole bay, no part of which may be out of sight. The sheet folds for it, which the camera need not wait for. A table has already said all that it covers. */
export const insetsForBay = (insets: Insets, screen: Screen, layout: Layout): Insets =>
  screen === 'game' && layout === 'portrait' && !insets.whole ? { ...insets, top: insets.top + LINES, bottom: Math.min(insets.bottom, FOLDED) } : insets

/** What is clear for a town. The sheet folds only for somebody who has asked to go there: whoever is taken there may still be reading it, and sees the town above it. */
export const insetsForTown = (insets: Insets, layout: Layout, asked: boolean): Insets => {
  const folded = insetsForBay(insets, 'game', layout)
  return asked ? folded : { ...folded, bottom: insets.bottom }
}

/** What the interface covers during a game: what the table says, and until then about as much. */
export function duringTheGame(layout: Layout, width: number, height: number, cover: Cover): Insets {
  if (cover) return cover
  if (layout === 'portrait') return width < TABLET
    ? { ...NO_INSETS, top: 60, bottom: Math.min(420, height * 0.48) }
    : { ...NO_INSETS, top: 60, bottom: 260 }
  if (layout === 'landscape') return { ...NO_INSETS, right: Math.min(340, width * 0.45) }
  return { ...NO_INSETS, top: 64, right: 352, bottom: 180 }
}
