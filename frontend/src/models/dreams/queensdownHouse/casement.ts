import type { Matrix4 } from 'three'
import { panel } from '../../kit/placing/panel'
import { placer } from '../../kit/placing/placer'
import type { Sculptor } from '../../sculpt/Sculptor'
import * as F from './finishes'

interface Casement {
  x: number
  y: number
  width: number
  height: number
  /** Panes side by side. */
  lights: number
  /** Horizontal bars, which every steel window of the time had plenty of. */
  bars?: number
  sill?: boolean
}

/** A steel window on a wall face: wide low panes, a thin dark frame and a sill of creased tiles. */
export function casement(s: Sculptor, face: Matrix4, { x, y, width, height, lights, bars = 3, sill = true }: Casement, high: boolean): void {
  const w = width / 2
  const edge = 0.005
  const put = placer(s, 0, face)
  // far off, the frame is flat and the sill is left out
  if (high) put([x - w - edge, x + w + edge], [y - edge, y + height + edge], [-0.002, 0.004], F.steelWindow)
  else panel(s, [x - w - edge, x + w + edge], [y - edge, y + height + edge], 0.003, F.steelWindow, face)
  panel(s, [x - w, x + w], [y, y + height], 0.0055, F.pane, face)
  for (let i = 1; i < lights; i++) {
    const at = x - w + (width * i) / lights
    panel(s, [at - 0.0032, at + 0.0032], [y, y + height], 0.0085, F.steelWindow, face)
  }
  const rows = high ? bars : 1
  for (let i = 1; i <= rows; i++) {
    const at = y + (height * i) / (rows + 1)
    panel(s, [x - w, x + w], [at - 0.0017, at + 0.0017], 0.0075, F.steelWindow, face)
  }
  if (sill && high) put([x - w - 0.012, x + w + 0.012], [y - 0.017, y - 0.005], [-0.002, 0.015], F.paleBrick)
}
