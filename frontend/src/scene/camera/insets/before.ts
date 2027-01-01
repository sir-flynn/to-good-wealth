import type { Layout } from '../../../ui/useLayout'
import { type Insets, NO_INSETS } from '../framing'
import type { Screen } from '.'

const TABLET = 768

/** Before a game a phone's canvas gets only the space its panels leave, so panels stand in front of the wider layouts alone. */
export function beforeTheGame(layout: Layout, screen: Screen, width: number, closeUp: boolean): Insets {
  if (layout === 'portrait' && width >= TABLET) return { ...NO_INSETS, bottom: screen === 'welcome' ? 580 : 690 }
  if (layout !== 'laptop') return NO_INSETS
  if (closeUp) return { ...NO_INSETS, left: 340, right: 420 }
  // the board runs a little way under the panels, which keeps the horizon in the picture
  return screen === 'welcome' ? { ...NO_INSETS, right: 300 } : { ...NO_INSETS, left: 150, right: 200 }
}

/** The most that the way back takes at the bottom while a dream is looked at in the lobby by itself. */
const ALONE = { upright: 170, wide: 110 }

/** What the interface covers in the lobby while its panels are folded away. */
export const insetsForAlone = (width: number, height: number): Insets => ({ ...NO_INSETS, bottom: height > width ? ALONE.upright : height < 560 ? 84 : ALONE.wide })
