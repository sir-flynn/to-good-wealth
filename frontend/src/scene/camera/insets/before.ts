import type { Layout } from '../../../ui/useLayout'
import { type Insets, NO_INSETS } from '../framing'
import type { Screen } from '.'

/** The edge of the table on a laptop. */
const EDGE = 100

/** Before a game a phone's canvas gets only the space that its papers leave, so they stand in front of a laptop's alone. There the board lies under what hangs from the top, and beside the one paper of the first page. A dream is only looked at closely with the papers folded away, which has edges of its own. */
export function beforeTheGame(layout: Layout, screen: Screen, width: number, _closeUp?: boolean): Insets {
  if (layout !== 'laptop') return NO_INSETS
  if (screen === 'welcome') return { ...NO_INSETS, top: 190, right: width < 1280 ? 432 : 520, bottom: EDGE }
  return { ...NO_INSETS, top: 62, bottom: EDGE }
}

/** The most that the way back takes at the bottom while a dream is looked at in the lobby by itself. */
const ALONE = { upright: 170, wide: 110 }

/** What the interface covers in the lobby while its panels are folded away. */
export const insetsForAlone = (width: number, height: number): Insets => ({ ...NO_INSETS, bottom: height > width ? ALONE.upright : height < 560 ? 84 : ALONE.wide })
