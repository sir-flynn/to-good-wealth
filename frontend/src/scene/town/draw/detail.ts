import type { Detail } from './town'

export type Level = 'low' | 'medium' | 'high' | 'ultra'

/** How the towns are drawn from the board: all six at once, each about two hundred dots wide. */
export const FAR: Record<Level, Detail> = {
  low: { least: 2.1, step: 6, heights: 128, paints: 256, steps: 0 },
  medium: { least: 1.15, step: 5, heights: 256, paints: 256, steps: 1 },
  high: { least: 0.92, step: 4, heights: 256, paints: 512, steps: 12 },
  ultra: { least: 0.8, step: 4, heights: 512, paints: 512, steps: 23 },
}
/** How the one town somebody has gone to see is drawn. */
export const NEAR: Record<Level, Detail> = {
  low: { least: 0.9, step: 4, heights: 256, paints: 512, steps: 0 },
  medium: { least: 0.52, step: 3, heights: 512, paints: 512, steps: 1 },
  high: { least: 0.36, step: 2, heights: 512, paints: 1024, steps: 12 },
  ultra: { least: 0.285, step: 2, heights: 1024, paints: 1024, steps: 23 },
}
