import type { Layout } from '../../../ui/useLayout'
import type { Insets } from '../framing'
import { beforeTheGame } from './before'
import { overTheWin } from './over'
import { type Covered, duringTheGame } from './table'

export { insetsForAlone } from './before'
export { insetsForBay, insetsForClose, insetsForTown, tooThinForLabels } from './table'

export type Screen = 'welcome' | 'lobby' | 'game' | 'over'

/** What the interface covers on each screen. */
export function insetsFor(screen: Screen, layout: Layout, width: number, height: number, closeUp: boolean, covered: Covered = null): Insets {
  if (screen === 'over') return overTheWin(layout, width, height)
  if (screen !== 'game') return beforeTheGame(layout, screen, width, closeUp)
  return duringTheGame(layout, width, height, covered)
}
