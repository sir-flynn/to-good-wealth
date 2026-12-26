import type { Matrix4 } from 'three'
import type { Finish } from '../../sculpt/finish'
import { finish } from '../../sculpt/finish'
import type { Sculptor } from '../../sculpt/Sculptor'
import { panel } from '../placing/panel'
import { placer } from '../placing/placer'
import type { Put } from '../placing/placer'

/** Dark glass by day, a lamplit room at dusk. */
export const windowPane = finish('#6d5a72', 0.18, { glow: 1.1 })

export interface SashWindow {
  x: number
  y: number
  width: number
  height: number
  frame: Finish
  /** Glazing bars across and up. */
  bars?: readonly [across: number, up: number]
  /** A plain raised surround, for walls with a great many windows. */
  plain?: boolean
}

/** Jambs, head and sill, standing proud so the glass sits back in the wall. */
function surround(put: Put, { x, y, width, height, frame }: SashWindow): void {
  const w = width / 2
  const edge = width * 0.1
  for (const side of [-1, 1]) {
    const at = x + side * (w + edge / 2)
    put([at - edge / 2, at + edge / 2], [y, y + height], [-0.004, 0.013], frame)
  }
  put([x - w - edge, x + w + edge], [y + height, y + height + edge], [-0.004, 0.013], frame)
  put([x - w - edge * 1.6, x + w + edge * 1.6], [y - edge * 1.2, y], [-0.004, 0.02], frame)
}

/** A framed window on a wall face: x runs along the wall, y is the sill. */
export function sashWindow(s: Sculptor, face: Matrix4, { x, y, width, height, frame, bars = [1, 1], plain = false }: SashWindow): void {
  const put = placer(s, 0, face)
  const w = width / 2
  const edge = width * 0.1
  if (plain) put([x - w - edge, x + w + edge], [y - edge * 1.2, y + height + edge], [-0.002, 0.008], frame)
  panel(s, [x - w, x + w], [y, y + height], plain ? 0.0085 : 0.004, windowPane, face)
  if (!plain) surround(put, { x, y, width, height, frame })
  const bar = width * 0.035
  for (let i = 1; i <= bars[0]; i++) {
    const at = x - w + (width * i) / (bars[0] + 1)
    panel(s, [at - bar, at + bar], [y, y + height], 0.01, frame, face)
  }
  for (let i = 1; i <= bars[1]; i++) {
    const at = y + (height * i) / (bars[1] + 1)
    panel(s, [x - w, x + w], [at - bar, at + bar], 0.0105, frame, face)
  }
}
