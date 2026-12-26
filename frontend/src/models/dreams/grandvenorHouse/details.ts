import type { Matrix4 } from 'three'
import { Vector3 } from 'three'
import { sashWindow } from '../../kit/buildings/sashWindow'
import { placer } from '../../kit/placing/placer'
import { upright } from '../../kit/shapes/upright'
import type { ProfilePoint } from '../../kit/shapes/upright'
import { turned } from '../../kit/turned/smooth'
import type { Span } from '../../sculpt/box'
import type { Sculptor } from '../../sculpt/Sculptor'
import * as F from './finishes'
import type { LOWER } from './plan'

interface Opening {
  width: number
  /** Panes side by side. */
  panes?: number
  keystone?: boolean
}

/** A white sash under a splayed keystone. x runs along the given face. */
export function sash(s: Sculptor, face: Matrix4, x: number, { y, height }: typeof LOWER, high: boolean, { width, panes = 3, keystone = true }: Opening): void {
  sashWindow(s, face, { x, y, width, height, frame: F.sash, bars: high ? [panes - 1, 5] : [1, 1], plain: !high })
  if (!keystone) return
  const foot = y + height + width * 0.06
  upright(s, [[x - 0.011, foot], [x + 0.011, foot], [x + 0.018, foot + 0.058], [x - 0.018, foot + 0.058]], -0.004, 0.014, F.portland, face)
}

/** A stepped stone cornice along a face. The entrance side has a row of small square teeth under it. */
export function cornice(s: Sculptor, face: Matrix4, x: Span, top: number, high: boolean, toothed = false): void {
  const put = placer(s, high ? 0.003 : 0, face)
  put([x[0] - 0.012, x[1] + 0.012], [top - 0.056, top - 0.034], [-0.02, 0.014], F.portland)
  put([x[0] - 0.04, x[1] + 0.04], [top - 0.02, top], [-0.02, 0.044], F.portland)
  if (!high) return
  put([x[0] - 0.026, x[1] + 0.026], [top - 0.036, top - 0.02], [-0.02, 0.018], F.portland, { bevel: 0 })
  if (!toothed) return
  const teeth = Math.round((x[1] - x[0]) / 0.036)
  for (let i = 0; i <= teeth; i++) {
    const at = x[0] + ((x[1] - x[0]) * i) / teeth
    put([at - 0.007, at + 0.007], [top - 0.034, top - 0.021], [0.016, 0.032], F.portland, { bevel: 0 })
  }
}

/** Brick laid in deep bands round a corner. `out` is the way the face runs away from it, along x. */
export function rustication(s: Sculptor, face: Matrix4, corner: number, out: 1 | -1, y: Span, high: boolean): void {
  const put = placer(s, 0, face)
  const bands = high ? 13 : 6
  const step = (y[1] - y[0]) / bands
  const x: Span = out > 0 ? [corner - 0.01, corner + 0.075] : [corner - 0.075, corner + 0.01]
  for (let i = 0; i < bands; i++) put(x, [y[0] + i * step, y[0] + (i + 0.78) * step], [-0.02, 0.01], F.rubbedBrick)
}

/** A flat brick pilaster with a stone foot and cap. */
export function pilaster(s: Sculptor, face: Matrix4, x: number, y: Span, high: boolean): void {
  const put = placer(s, high ? 0.003 : 0, face)
  put([x - 0.036, x + 0.036], y, [-0.01, 0.02], F.rubbedBrick)
  put([x - 0.046, x + 0.046], [y[0], y[0] + 0.036], [-0.01, 0.03], F.portland)
  put([x - 0.044, x + 0.044], [y[1] - 0.024, y[1]], [-0.01, 0.03], F.portland)
}

/** A triangular gable: brick between raking stone cornices, with a round window held in four keystones. */
export function pediment(s: Sculptor, face: Matrix4, half: number, foot: number, apex: number, depth: number, high: boolean, toothed = false): void {
  const slope = (apex - foot) / half
  upright(s, [[-half, foot], [half, foot], [0, apex]], -depth, 0.012, F.redBrick, face)
  const eaves = half + 0.045
  const ridge = apex + 0.045 * slope
  for (const side of [-1, 1]) {
    upright(s, [[side * eaves, foot - 0.002], [side * half, foot - 0.002], [0, apex - 0.002], [0, ridge + 0.014], [side * eaves, foot + 0.014]], -depth, 0.044, F.portland, face)
    upright(s, [[side * eaves, foot + 0.014], [0, ridge + 0.014], [0, ridge + 0.022], [side * eaves, foot + 0.022]], -depth, 0.03, F.lead, face)
    if (!high || !toothed) continue
    const teeth = Math.round(half / 0.036)
    for (let i = 1; i < teeth; i++) {
      const x = (side * half * i) / teeth
      const y = apex - Math.abs(x) * slope - 0.014
      upright(s, [[x - 0.007, y - 0.008], [x + 0.007, y - 0.008], [x + 0.007, y + 0.012], [x - 0.007, y + 0.012]], 0.012, 0.032, F.portland, face)
    }
  }
  const eye = foot + (apex - foot) * 0.42
  const r = (apex - foot) * 0.15
  const disc = (radius: number) => Array.from({ length: high ? 18 : 10 }, (_, i): ProfilePoint => {
    const a = (i / (high ? 18 : 10)) * Math.PI * 2
    return [Math.cos(a) * radius, eye + Math.sin(a) * radius]
  })
  for (let i = 0; i < 4; i++) {
    const [c, d] = [Math.cos((i * Math.PI) / 2), Math.sin((i * Math.PI) / 2)]
    const key = [[r * 0.9, -r * 0.24], [r * 2.1, -r * 0.42], [r * 2.1, r * 0.42], [r * 0.9, r * 0.24]]
    upright(s, key.map(([u, v]): ProfilePoint => [u * c - v * d, eye + u * d + v * c]), 0.006, 0.022, F.portland, face)
  }
  upright(s, disc(r * 1.22), 0.006, 0.024, F.portland, face)
  upright(s, disc(r * 0.9), 0.006, 0.028, F.pane, face)
  if (!high) return
  const put = placer(s, 0, face)
  put([-0.002, 0.002], [eye - r * 0.9, eye + r * 0.9], [0.026, 0.031], F.sash)
  put([-r * 0.9, r * 0.9], [eye - 0.002, eye + 0.002], [0.026, 0.031], F.sash)
}

/** A stone ball on a small moulded foot. */
export function ballFinial(s: Sculptor, x: number, y: number, z: number, r: number, high: boolean): void {
  const rings = high ? 5 : 3
  const ball = Array.from({ length: rings + 1 }, (_, i): [number, number] => {
    const a = -1.2 + ((Math.PI / 2 + 1.2) * i) / rings
    return [Math.max(0.0001, Math.cos(a) * r), r * 1.75 + Math.sin(a) * r]
  })
  turned(s, [[r * 0.95, 0], [r * 0.95, r * 0.3], [r * 0.5, r * 0.6], ...ball], new Vector3(x, y, z), high ? 9 : 6, F.portland)
}
