import type { Layout } from '../../../ui/useLayout'
import type { Insets } from '../framing'

/** How wide the paper is, by the width of the window, as in EndPaper.module.css. */
const PAPER = { laptop: (width: number) => Math.min(592, Math.max(440, width * 0.434)), side: (width: number) => Math.min(488, width * 0.645) }
/** Up to where the steps and the place cards on them hide the most, and so a little of what is behind them is cut off. */
const STEPS = { laptop: (height: number) => 26 + Math.min(360, height * 0.47) * 0.75, side: 96, upright: 270 }

/** What is clear as the game ends: beside the paper and over the steps. On a phone held upright that is what shows round the steps. */
export function overTheWin(layout: Layout, width: number, height: number): Insets {
  if (layout === 'portrait') return { top: 56, right: 0, bottom: height - STEPS.upright, left: 0 }
  if (layout === 'landscape') return { top: 48, right: PAPER.side(width) + 30, bottom: STEPS.side, left: 0 }
  return { top: 62, right: PAPER.laptop(width) + 64, bottom: STEPS.laptop(height), left: 0 }
}
