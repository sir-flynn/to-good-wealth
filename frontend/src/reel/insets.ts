import { type Insets, NO_INSETS } from '../scene/camera/framing'
import type { Layout } from '../ui/useLayout'

const TABLET = 768

/**
 * The most of an upright phone that a card may take, as in Reel.module.css. The picture always leaves that much, so that a tall card
 * coming after a short one finds the piece and its space already out of its way.
 */
const sheetHeight = (height: number) => Math.min(480, height * 0.6)

/** What stands in front of the reel's picture: the words, and the card and the money where a game has them. */
export function reelInsets(layout: Layout, width: number, height: number, table: boolean): Insets {
  if (layout === 'laptop') return { ...NO_INSETS, top: 170, bottom: 24, right: table ? 368 : 0 }
  if (layout === 'landscape') return { ...NO_INSETS, top: 66, bottom: 76, right: table ? 320 : 0 }
  if (width >= TABLET) return { ...NO_INSETS, top: 190, bottom: table ? 320 : 40 }
  return { ...NO_INSETS, top: 142, bottom: table ? sheetHeight(height) : 40 }
}

/** The same once the reel is over and its last panel is up, as on the win screen of a game. */
export function endingInsets(layout: Layout, width: number, covered: number | null): Insets {
  if (layout === 'portrait') return { ...NO_INSETS, top: 60, bottom: covered ?? 380 }
  return { ...NO_INSETS, top: 40, left: Math.min(480, width * 0.57) }
}
