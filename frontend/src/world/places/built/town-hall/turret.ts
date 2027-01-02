import type { Point, Spot } from '../../kit/building/Faces'
import type { Kit } from '../../kit/building/Kit'
import { type Wall, wall } from '../../kit/building/Walls'
import { rect } from '../curves'
import type { Work } from '../kind'
import { arched, band, block, ellipse, facing, limb, plate, turned } from './draw'
import { PITCH, RIDGE, TURRET } from './measures'

const TAU = Math.PI * 2
const [WHITE, SHADED, LEAD, GOLD, DIAL] = ['#e4e1d6', '#bcb9ae', '#7d8388', '#cf9a2e', '#0d467f']
const HALF = 0.85
/** The stage with the clock, the stage with the bell, the dome, and the tip of the vane. */
const [FOOT, CLOCK, BELL, DOME, TIP] = [RIDGE - HALF * PITCH - 0.1, RIDGE + 2.62, RIDGE + 2.78, RIDGE + 4.3, RIDGE + 6.2]
/** Strokes of the figures, each from its foot to its head across a square. */
const STROKES: Record<string, [number, number][]> = { I: [[0, 0]], V: [[0, -0.42], [0, 0.42]], X: [[-0.4, 0.4], [0.4, -0.4]] }
const WIDTHS: Record<string, number> = { I: 0.42, V: 1, X: 1 }
const HOURS = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']

/** A blue dial with gold figures, at half past five. */
function dial(k: Kit, W: Wall, y: number) {
  const [s, r, n] = [W.length / 2, 0.675, k.fine ? 32 : 18]
  const front: Point = [W.facing[0], 0, W.facing[1]]
  plate(k, 'painted', W, ellipse(s, y, r, r, n), [], 0, 0.03, DIAL, { bare: true })
  band(k, 'plain', W, ellipse(s, y, r - 0.05, r - 0.05, n), ellipse(s, y, r + 0.02, r + 0.02, n), 0, 0.07, GOLD)
  /** A stroke on the dial: from and to, along the radius and across it, at an hour. Time runs to the right of whoever looks, where the wall runs to the left. */
  const stroke = (turn: number, [x0, y0]: Spot, [x1, y1]: Spot, wide: number, out: number) => {
    const [c, n_] = [Math.cos(turn), Math.sin(turn)]
    const at = (x: number, up: number): Point => W.at(s - (x * c + up * n_), y + up * c - x * n_, out)
    facing(k, 'plain', [at(x0 - wide, y0), at(x0 + wide, y0), at(x1 + wide, y1), at(x1 - wide, y1)], '#d8981f', front)
  }
  HOURS.forEach((figures, hour) => {
    const turn = hour / 12 * TAU
    const [size, letters] = [0.165, [...figures]]
    let x = -letters.reduce((sum, letter) => sum + WIDTHS[letter], 0) / 2
    for (const letter of letters) {
      const middle = x + WIDTHS[letter] / 2
      for (const [a, b] of STROKES[letter]) stroke(turn, [(middle + a) * size * 0.62, 0.41], [(middle + b) * size * 0.62, 0.41 + size], 0.013, 0.036)
      x += WIDTHS[letter]
    }
  })
  if (k.fine) for (let i = 0; i < 60; i++) stroke(i / 60 * TAU, [0, 0.592], [0, 0.618], i % 5 ? 0.004 : 0.011, 0.036)
  stroke(TAU / 2, [0, -0.14], [0, 0.55], 0.018, 0.06)
  stroke(5.5 / 12 * TAU, [0, -0.1], [0, 0.34], 0.028, 0.05)
  plate(k, 'gilt', W, ellipse(s, y, 0.05, 0.05, 8), [], 0.03, 0.07, GOLD)
}

/** The white timber turret with its clock and its bell, the lead dome, and the golden fish that shows the wind. */
export function turret({ k, detail }: Work) {
  k.group = 'own turret'
  const ring = rect(-HALF, TURRET - HALF, HALF, TURRET + HALF)
  const outline: Spot[] = [ring[1], ring[2], ring[3], ring[0]]
  outline.forEach((a, i) => {
    const W = wall(a, outline[(i + 1) % 4])
    k.face('white', W, 0, W.length, FOOT - 0.3, CLOCK, 0, WHITE)
    for (const s of [0.08, W.length - 0.08]) k.block('white', W, s - 0.08, s + 0.08, FOOT, CLOCK, 0, 0.045, WHITE)
    dial(k, W, CLOCK - 0.87)
  })
  k.sweep('lead', outline, [[0.02, FOOT - 0.2], [0.12, RIDGE - 0.1], [0.05, RIDGE + 0.12]], LEAD)
  k.sweep('white', outline, [[0.03, CLOCK - 0.12], [0.09, CLOCK - 0.08], [0.09, CLOCK], [0.2, CLOCK + 0.05], [0.2, CLOCK + 0.12], [-0.3, CLOCK + 0.2]], WHITE)

  // eight sides with an opening in each, and slats across it
  const apothem = 0.72
  const half = apothem * Math.tan(Math.PI / 8)
  for (let i = 0; i < 8; i++) {
    const t = i / 8 * TAU
    const [p, q] = [Math.sin(t), Math.cos(t)]
    const spot = (along: number): Spot => [p * apothem + q * along, TURRET + q * apothem - p * along]
    const W = wall(spot(half), spot(-half))
    const hole = arched(half, half * 1.24, BELL + 0.22, DOME - 0.52, k.fine ? 8 : 4)
    plate(k, 'white', W, block(0, BELL - 0.1, half * 2, DOME - 0.06), [hole], -0.09, 0, WHITE, { edge: SHADED, bare: true })
    k.face('lead', W, 0.02, half * 2 - 0.02, BELL, DOME - 0.1, -0.13, '#25282b')
    for (let n = 0, y = BELL + 0.27; y < DOME - 0.35; n++, y += k.fine ? 0.105 : 0.2) facing(k, 'white', [W.at(half * 0.38, y, 0), W.at(half * 1.62, y, 0), W.at(half * 1.62, y + 0.09, -0.08), W.at(half * 0.38, y + 0.09, -0.08)], '#a9a79d', [W.facing[0], 1, W.facing[1]])
    k.block('white', W, -0.01, 0.05, BELL, DOME - 0.08, 0, 0.03, WHITE)
    k.block('white', W, half * 2 - 0.05, half * 2 + 0.01, BELL, DOME - 0.08, 0, 0.03, WHITE)
  }
  const sides = detail.garden === 'whole' ? 24 : 16
  const eighth = TAU / 16
  k.lathe('white', 0, TURRET, [[0.79, DOME - 0.12], [0.84, DOME - 0.08], [0.84, DOME - 0.02], [0.98, DOME + 0.03], [0.98, DOME + 0.1], [0.84, DOME + 0.13]], WHITE, 16)
  const curve = Array.from({ length: 8 }, (_, i): [number, number] => [Math.max(0.05, Math.cos(i / 7 * Math.PI / 2) * 0.86), DOME + 0.11 + Math.sin(i / 7 * Math.PI / 2) * 0.82])
  turned(k, 'lead', 0, TURRET, curve, LEAD, sides)
  for (let i = 0; i < 8; i++) { // ribs of lead down the dome
    const t = eighth + i / 8 * TAU
    const [p, q] = [Math.sin(t), Math.cos(t)]
    curve.slice(1).forEach(([r1, y1], n) => {
      const [r0, y0] = curve[n]
      const at = (r: number, y: number, along: number, up: number): Point => [p * (r + up) + q * along, y + up * 0.5, TURRET + q * (r + up) - p * along]
      facing(k, 'lead', [at(r0, y0, -0.03, 0.035), at(r0, y0, 0.03, 0.035), at(r1, y1, 0.03, 0.035), at(r1, y1, -0.03, 0.035)], '#949a9e', [p, 1, q])
      for (const d of [-0.03, 0.03]) facing(k, 'lead', [at(r0, y0, d, 0.035), at(r0, y0, d, -0.02), at(r1, y1, d, -0.02), at(r1, y1, d, 0.035)], '#666c70', [q * d, 0, -p * d])
    })
  }
  const top = DOME + 0.92
  turned(k, 'lead', 0, TURRET, [[0.13, top - 0.03], [0.1, top + 0.06], [0.05, top + 0.1]], LEAD, 10)
  turned(k, 'gilt', 0, TURRET, Array.from({ length: 7 }, (_, i): [number, number] => [Math.max(0, Math.sin(i / 6 * Math.PI)) * 0.15, top + 0.22 - Math.cos(i / 6 * Math.PI) * 0.15]), GOLD, 12)
  turned(k, 'iron', 0, TURRET, [[0.026, top], [0.018, TIP]], '#26282a', 6)
  const cross = top + 0.52
  for (const [a, b] of [[[-0.3, cross, TURRET], [0.3, cross, TURRET]], [[0, cross, TURRET - 0.3], [0, cross, TURRET + 0.3]]] as [Point, Point][]) limb(k, 'iron', a, b, 0.012, 0.012, '#26282a', 4)
  // the fish heads into the wind, which blows from the sea
  const turn = 0.3
  const F = wall([Math.cos(turn) * 0.5, TURRET - Math.sin(turn) * 0.5], [-Math.cos(turn) * 0.5, TURRET + Math.sin(turn) * 0.5])
  const fish: Spot[] = [[0.95, 0.02], [0.86, 0.11], [0.66, 0.16], [0.56, 0.24], [0.44, 0.155], [0.2, 0.05], [0.03, 0.17], [0.08, 0], [0.03, -0.15], [0.2, -0.045], [0.42, -0.12], [0.52, -0.2], [0.6, -0.13], [0.84, -0.09]]
  plate(k, 'gilt', F, fish.map(([s, y]): Spot => [s, TIP - 0.24 + y]), [], -0.02, 0.02, GOLD, { back: true })
}
