import { Vector3 } from 'three'
import { box } from '../../sculpt/box'
import * as P from '../../sculpt/palette'
import type { Sculptor } from '../../sculpt/Sculptor'
import { at } from '../../kit/placing/at'
import { placed } from '../../kit/placing/placed'
import { facet } from '../../kit/shapes/facet'
import { whitePaint } from './finishes'

const HALF = 0.1

type Stroke = readonly [x0: number, y0: number, x1: number, y1: number]

/** Letters drawn as strokes on a board one unit wide and 1.4 high. */
const STROKES: Record<string, readonly Stroke[]> = {
  A: [[0.1, 0, 0.5, 1.4], [0.9, 0, 0.5, 1.4], [0.24, 0.48, 0.76, 0.48]],
  B: [[0.15, 0, 0.15, 1.4], [0.15, 1.4, 0.65, 1.4], [0.65, 1.4, 0.8, 1.2], [0.8, 1.2, 0.65, 0.76], [0.15, 0.76, 0.65, 0.76], [0.65, 0.76, 0.88, 0.5], [0.88, 0.5, 0.88, 0.22], [0.88, 0.22, 0.65, 0], [0.15, 0, 0.65, 0]],
  C: [[0.9, 1.25, 0.5, 1.4], [0.5, 1.4, 0.14, 1.1], [0.14, 1.1, 0.14, 0.3], [0.14, 0.3, 0.5, 0], [0.5, 0, 0.9, 0.15]],
  E: [[0.15, 0, 0.15, 1.4], [0.15, 1.4, 0.88, 1.4], [0.15, 0.72, 0.75, 0.72], [0.15, 0, 0.88, 0]],
  F: [[0.15, 0, 0.15, 1.4], [0.15, 1.4, 0.88, 1.4], [0.15, 0.72, 0.75, 0.72]],
  H: [[0.12, 0, 0.12, 1.4], [0.88, 0, 0.88, 1.4], [0.12, 0.7, 0.88, 0.7]],
  K: [[0.15, 0, 0.15, 1.4], [0.15, 0.6, 0.88, 1.4], [0.35, 0.8, 0.9, 0]],
  M: [[0.08, 0, 0.08, 1.4], [0.08, 1.4, 0.5, 0.5], [0.5, 0.5, 0.92, 1.4], [0.92, 1.4, 0.92, 0]],
}

const near = (x: number, y: number, [x0, y0, x1, y1]: Stroke): number => {
  const [dx, dy] = [x1 - x0, y1 - y0]
  const t = Math.min(1, Math.max(0, ((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy)))
  return Math.hypot(x - x0 - t * dx, y - y0 - t * dy)
}

/** Paints the letter: strokes stop where they meet, a round dab covers each corner, and only loose ends run on square. */
function paint(s: Sculptor, strokes: readonly Stroke[], high: boolean): void {
  const lay = (points: [number, number][], z: number) => facet(s, points.map(([u, v]) => new Vector3(u - 0.5, v + 0.3, z)), P.bronze)
  // each layer a hair above the last so they never fight
  const top = 0.03 + strokes.length * 0.004
  const corners = new Map<string, [number, number]>()
  for (const [i, stroke] of strokes.entries()) {
    const [x0, y0, x1, y1] = stroke
    const length = Math.hypot(x1 - x0, y1 - y0)
    const [ux, uy] = [(x1 - x0) / length, (y1 - y0) / length]
    const others = strokes.filter((other) => other !== stroke)
    const run = (x: number, y: number) => {
      if (others.some(([a, b, c, d]) => (a === x && b === y) || (c === x && d === y))) corners.set(`${x},${y}`, [x, y])
      return others.some((other) => near(x, y, other) < HALF / 2) ? 0 : HALF
    }
    const [from, to] = [-run(x0, y0), length + run(x1, y1)]
    const corner = (along: number, across: number): [number, number] => [x0 + ux * along - uy * across, y0 + uy * along + ux * across]
    lay([corner(from, -HALF), corner(to, -HALF), corner(to, HALF), corner(from, HALF)], 0.03 + i * 0.004)
  }
  if (!high) return // too small to see from afar
  for (const [x, y] of corners.values()) {
    lay(Array.from({ length: 8 }, (_, i): [number, number] => {
      const turn = (i * Math.PI) / 4
      return [x + HALF * Math.cos(turn), y + HALF * Math.sin(turn)]
    }), top)
  }
}

/** An arena marker leaning back a little, so its letter reads from above. */
export function marker(s: Sculptor, letter: string, x: number, y: number, z: number, raised: number, high: boolean): void {
  const size = 0.07
  if (raised > 0) box(s, [x - 0.007, x + 0.007], [y, y + raised + 0.004], [z - 0.02, z - 0.006], whitePaint)
  placed(s, at(x, y + raised, z, size, { pitch: -0.55 }), (m) => {
    box(m, [-0.85, 0.85], [0, 2], [-0.12, 0], whitePaint)
    paint(m, STROKES[letter], high)
  })
}
