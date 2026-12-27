import { type Insets, NO_INSETS } from '../scene/camera/framing'
import type { Layout } from '../ui/useLayout'

const TABLET = 768

/** What stands in front of the reel's picture: the words, and the card and the money where a game has them. */
export function reelInsets(layout: Layout, width: number, height: number, table: boolean, covered: number | null): Insets {
  if (layout === 'laptop') return { ...NO_INSETS, top: 170, bottom: 24, right: table ? 368 : 0 }
  if (layout === 'landscape') return { ...NO_INSETS, top: 40, bottom: 76, right: table ? 320 : 0 }
  if (width >= TABLET) return { ...NO_INSETS, top: 190, bottom: table ? 320 : 40 }
  return { ...NO_INSETS, top: 176, bottom: table ? (covered ?? Math.min(420, height * 0.48)) : 40 }
}

/** The same once the reel is over and its last panel is up, as on the win screen of a game. */
export function endingInsets(layout: Layout, width: number, covered: number | null): Insets {
  if (layout === 'portrait') return { ...NO_INSETS, top: 60, bottom: covered ?? 380 }
  return { ...NO_INSETS, top: 40, left: Math.min(480, width * 0.57) }
}
