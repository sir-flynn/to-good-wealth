import type { Layout } from '../../ui/useLayout'
import { type Insets, NO_INSETS } from './framing'

export type Screen = 'welcome' | 'lobby' | 'game' | 'over'

const TABLET = 768
/** The most of a phone's height that the win panel takes, as in WinScreen.module.css. */
const WIN_PANEL = 0.72
const THIN = 110

/** Before a game a phone's canvas gets only the space its panels leave, so panels stand in front of the wider layouts alone. */
function beforeTheGame(layout: Layout, screen: Screen, width: number, closeUp: boolean): Insets {
  if (layout === 'portrait' && width >= TABLET) return { ...NO_INSETS, bottom: screen === 'welcome' ? 580 : 690 }
  if (layout !== 'laptop') return NO_INSETS
  if (closeUp) return { ...NO_INSETS, left: 340, right: 420 }
  // the board runs a little way under the panels, which keeps the horizon in the picture
  return screen === 'welcome' ? { ...NO_INSETS, right: 300 } : { ...NO_INSETS, left: 150, right: 200 }
}

function overTheWin(layout: Layout, width: number, height: number): Insets {
  if (layout === 'portrait') return { ...NO_INSETS, bottom: height * (width < TABLET ? WIN_PANEL : 0.6) }
  if (layout === 'landscape') return { ...NO_INSETS, left: Math.min(520, width * 0.75) }
  return { ...NO_INSETS, left: Math.min(480, width * 0.57) }
}

/** So little of the board is showing that a label over a piece would be cut off by the panel, or hide the piece. */
export const tooThinForLabels = (width: number, height: number, covered: number | null) =>
  width < TABLET && height > width && covered !== null && height - covered < THIN

/** The race and the way back from the wide view, below the bar at the top of a phone held upright. The board may run on under them, but the whole bay may not. */
const LINES = 100

/** The most that is left of the sheet on a phone held upright while the whole bay is in view: how to unfold it, the way to a dream, and the bar. */
const FOLDED = 200

/** What is clear for the whole bay, no part of which may be out of sight. The sheet folds for it, which the camera need not wait for. */
export const insetsForBay = (insets: Insets, screen: Screen, layout: Layout, lines = 0): Insets =>
  screen === 'game' && layout === 'portrait' ? { ...insets, top: Math.max(insets.top + LINES, lines), bottom: Math.min(insets.bottom, FOLDED) } : insets

/** What is clear for a town. The sheet folds only for somebody who has asked to go there: whoever is taken there may still be reading it, and sees the town above it. */
export const insetsForTown = (insets: Insets, layout: Layout, asked: boolean): Insets => {
  const folded = insetsForBay(insets, 'game', layout)
  return asked ? folded : { ...folded, bottom: insets.bottom }
}

/** What is clear for the space in play, seen by itself, which may not lie under the lines either while a fifth of the window is left, as frame() goes no smaller. */
export const insetsForClose = (insets: Insets, height: number, lines: number): Insets => ({ ...insets, top: Math.max(insets.top, Math.min(lines, height * 0.8 - insets.bottom)) })

/** The most that the way back takes at the bottom while a dream is looked at in the lobby by itself. */
const ALONE = { upright: 170, wide: 110 }

/** What the interface covers in the lobby while its panels are folded away. */
export const insetsForAlone = (width: number, height: number): Insets => ({ ...NO_INSETS, bottom: height > width ? ALONE.upright : height < 560 ? 84 : ALONE.wide })

/** What the interface covers on each screen. */
export function insetsFor(screen: Screen, layout: Layout, width: number, height: number, closeUp: boolean, covered: number | null = null): Insets {
  if (screen === 'over') return overTheWin(layout, width, height)
  if (screen !== 'game') return beforeTheGame(layout, screen, width, closeUp)
  if (layout === 'portrait') return width < TABLET
    ? { ...NO_INSETS, top: 60, bottom: covered ?? Math.min(420, height * 0.48) }
    : { ...NO_INSETS, top: 60, bottom: 260 }
  if (layout === 'landscape') return { ...NO_INSETS, right: Math.max(covered ?? 0, Math.min(340, width * 0.45)) }
  return { ...NO_INSETS, top: 64, right: Math.max(covered ?? 0, 320) + 32, bottom: 180 } // the race and the news at the bottom left hide no icon
}
