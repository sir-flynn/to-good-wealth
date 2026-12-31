// Setting level plots out along a street.
import type { Spot } from '../../../src/scene/town/kit/sums'
import { measured } from './land'

/** A plot before it has a height: the middle of its front, the way it looks (0 is towards the board), and its size. */
export interface Plot { x: number; z: number; turn: number; wide: number; deep: number; bow: number; high?: number }

const DEGREES = 180 / Math.PI

export const plot = (x: number, z: number, turn: number, wide: number, deep: number, high?: number): Plot => ({ x, z, turn: turn / DEGREES, wide, deep, bow: 0, high })

/**
 * Plots side by side along a line, their fronts `off` metres from it. `side` 1 puts them on the left of the way the line runs, seen from
 * above with the board at the bottom of the page. `start` is how far along the first begins; a number in `widths` below zero is a gap.
 */
export function row(line: readonly Spot[], { side = 1, off, start = 0, widths, gap = 2.2, deep = 14 }: { side?: 1 | -1; off: number; start?: number; widths: number[]; gap?: number; deep?: number | number[] }): Plot[] {
  const way = measured(line)
  const edge = (s: number) => {
    const p = way.point(s)
    return { x: p.x + p.tz * side * off, z: p.z - p.tx * side * off }
  }
  const onward = (from: number, wide: number) => {
    const a = edge(from)
    let s = from
    while (s < from + wide * 4) {
      const b = edge((s += 0.05))
      if (Math.hypot(b.x - a.x, b.z - a.z) >= wide) break
    }
    return s
  }
  const plots: Plot[] = []
  let s = start
  for (const wide of widths) {
    if (wide < 0) {
      s = onward(s, -wide)
      continue
    }
    const end = onward(s, wide)
    const [a, b, middle] = [edge(s), edge(end), edge((s + end) / 2)]
    const [x, z] = [(a.x + b.x) / 2, (a.z + b.z) / 2]
    // the front looks back across the street
    const [nx, nz] = [(-(b.z - a.z) / wide) * side, ((b.x - a.x) / wide) * side]
    const bow = -((middle.x - x) * nx + (middle.z - z) * nz)
    plots.push({ x, z, turn: Math.atan2(nx, nz), wide, deep: Array.isArray(deep) ? deep[plots.length % deep.length] : deep, bow: Math.abs(bow) < 0.2 ? 0 : bow })
    s = onward(end, gap)
  }
  return plots
}

/** The four corners of a plot, or of one a little larger. */
export function corners({ x, z, turn, wide, deep, bow }: Plot, more = 0): Spot[] {
  const [c, s] = [Math.cos(turn), Math.sin(turn)]
  const at = (u: number, v: number): Spot => [x + u * c + v * s, z + v * c - u * s]
  const [h, back] = [wide / 2 + more, -deep - more - Math.max(0, bow)]
  return [at(-h, more + Math.max(0, -bow)), at(h, more + Math.max(0, -bow)), at(h, back), at(-h, back)]
}
