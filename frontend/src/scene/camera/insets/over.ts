import type { Layout } from '../../../ui/useLayout'
import { type Insets, NO_INSETS } from '../framing'

const TABLET = 768
/** The most of a phone's height that the win panel takes, as in WinScreen.module.css. */
const WIN_PANEL = 0.72

export function overTheWin(layout: Layout, width: number, height: number): Insets {
  if (layout === 'portrait') return { ...NO_INSETS, bottom: height * (width < TABLET ? WIN_PANEL : 0.6) }
  if (layout === 'landscape') return { ...NO_INSETS, left: Math.min(520, width * 0.75) }
  return { ...NO_INSETS, left: Math.min(480, width * 0.57) }
}
