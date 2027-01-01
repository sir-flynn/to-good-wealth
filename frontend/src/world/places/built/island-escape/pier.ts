import type { Point, Spot } from '../../kit/building/Faces'
import type { Work } from '../kind'
import { edge, FLOOR, HUTS, JETTY, jetty, LAMP_HIGH, LAMPS, sand } from './measures'
import { BRANCH_WIDE } from './hut'

const [DRY, DARK, PILE, WEED] = ['#b3a08a', '#6f5f50', '#a8988f', '#5f6550']
const FROM = -1.2

/** The jetty on its piles, with planks across it, ropes along it, low lamps and a branch to every hut. */
export function pier({ k, at, lamps, whole, detail }: Work, sea: number) {
  k.group = 'own pier'
  const deck = sea + JETTY.deck
  const sides = whole ? 8 : 5
  const post = ([u, v]: Spot, top: number, thick = 0.13) => {
    const foot = Math.min(sea + FLOOR, at(u, v)) - 0.3
    const wet = at(u, v) < sea
    if (wet) k.lathe('stucco', u, v, [[thick * 1.05, foot], [thick * 1.03, sea + 0.45]], WEED, sides)
    k.lathe('stucco', u, v, [[thick, wet ? sea + 0.45 : foot], [thick, top - 0.03], [thick * 0.8, top]], PILE, sides)
    k.lathe('stucco', u, v, [[thick * 0.8, top], [0, top + 0.02]], PILE, sides)
  }
  /** Boards from one pair of corners to the next, with their edges and the dark underneath. */
  const planks = (a: Spot, b: Spot, c: Spot, d: Spot, y: number, from: number, to: number, wide: number, colour: string) => {
    const p = ([u, v]: Spot, up = 0): Point => [u, y + up, v]
    k.quad('boards', p(a), p(b), p(c), p(d), colour, [[0, from], [wide, from], [wide, to], [0, to]])
    k.quad('boards', p(b, -0.07), p(a, -0.07), p(d, -0.07), p(c, -0.07), DARK)
    k.quad('boards', p(b, -0.07), p(c, -0.07), p(c), p(b), '#8f7d6a', [[0, 0], [0.07, 0], [0.07, to - from], [0, to - from]])
    k.quad('boards', p(d, -0.07), p(a, -0.07), p(a), p(d), '#8f7d6a', [[0, 0], [0.07, 0], [0.07, to - from], [0, to - from]])
  }
  const half = JETTY.wide / 2
  const along = (far: number, right: number): Spot => {
    if (far >= 0) return jetty(far, right)
    const [[a, b], [c, d]] = [jetty(0, right), jetty(1, right)]
    return [a + (c - a) * far, b + (d - b) * far]
  }
  const step = whole ? 1 : 2
  const tones = [DRY, '#ab967f', '#b9ada0', '#a8937a', '#b5a694']
  for (let s = FROM; s < JETTY.long - 0.01; s += step) {
    const t = Math.min(JETTY.long, s + step)
    planks(along(s, -half), along(s, half), along(t, half), along(t, -half), deck, s, t, JETTY.wide, tones[Math.abs(Math.round(s * 7)) % tones.length])
  }
  for (const side of [-1, 1]) for (let s = FROM; s < JETTY.long - 0.01; s += 4) { // the beams beneath its edges
    const t = Math.min(JETTY.long, s + 4)
    const [a, b, c, d] = [along(s, side * half * 0.86 - 0.08), along(s, side * half * 0.86 + 0.08), along(t, side * half * 0.86 + 0.08), along(t, side * half * 0.86 - 0.08)]
    const p = ([u, v]: Spot, y: number): Point => [u, deck - y, v]
    k.quad('boards', p(b, 0.32), p(c, 0.32), p(c, 0.06), p(b, 0.06), '#7f6d5b')
    k.quad('boards', p(d, 0.32), p(a, 0.32), p(a, 0.06), p(d, 0.06), '#7f6d5b')
    k.quad('boards', p(b, 0.32), p(a, 0.32), p(d, 0.32), p(c, 0.32), DARK)
  }
  const lit = new Set<number>(LAMPS)
  const nodes: number[] = []
  for (let s = 1; s < JETTY.long; s += 4) nodes.push(s)
  nodes.push(JETTY.long - 0.15)
  /** Where a branch leaves, no rope bars the way. */
  const open = (s: number, t: number, side: number) => HUTS.some(({ foot }, i) => (i % 2 ? -1 : 1) === side && [s, (s + t) / 2, t].some((each) => Math.hypot(...([0, 1] as const).map((n) => jetty(each, side * half)[n] - foot[n])) < 1.5))
  for (const side of [-1, 1]) nodes.forEach((s, i) => {
    const spot = jetty(s, side * (half - 0.02))
    post(spot, deck + (side > 0 && lit.has(s) ? LAMP_HIGH - JETTY.deck - 0.26 : 0.96))
    const next = nodes[i + 1]
    if (next === undefined || open(s, next, side)) return
    for (const high of [0.86, 0.46]) rope(jetty(s, side * (half - 0.02)), jetty(next, side * (half - 0.02)), deck + high)
  })
  function rope(a: Spot, b: Spot, y: number) {
    const pieces = whole ? 6 : 2
    const at_ = (i: number): Point => {
      const t = i / pieces
      return [a[0] + (b[0] - a[0]) * t, y - 0.17 * 4 * t * (1 - t), a[1] + (b[1] - a[1]) * t]
    }
    const [du, dv] = [(b[1] - a[1]) / 4 * 0.022, -(b[0] - a[0]) / 4 * 0.022]
    for (let i = 0; i < pieces; i++) {
      const [[u, h, v], [p, j, q]] = [at_(i), at_(i + 1)]
      const ring = ([x, yy, z]: Point): Point[] => [[x + du, yy - 0.013, z + dv], [x - du, yy - 0.013, z - dv], [x, yy + 0.024, z]]
      const [e, f] = [ring([u, h, v]), ring([p, j, q])]
      for (const [m, n] of [[0, 1], [1, 2], [2, 0]]) k.quad('painted', e[m], e[n], f[n], f[m], '#b8a888')
    }
  }
  for (const s of LAMPS) {
    const [u, v] = jetty(s, half - 0.02)
    lamps.push({ u, v, y: sea + LAMP_HIGH, round: false })
    k.lathe('painted', u, v, [[0.25, sea + LAMP_HIGH + 0.24], [0.06, sea + LAMP_HIGH + 0.4], [0, sea + LAMP_HIGH + 0.41]], '#4b3a2c', 6)
  }
  for (const { foot, door } of HUTS) {
    const far = Math.hypot(door[0] - foot[0], door[1] - foot[1])
    const [p, q] = [(door[0] - foot[0]) / far, (door[1] - foot[1]) / far]
    const w = BRANCH_WIDE / 2
    const spot = (s: number, right: number): Spot => [foot[0] + p * s - q * right, foot[1] + q * s + p * right]
    for (let s = -0.9; s < far + 0.5; s += 1) planks(spot(s, -w), spot(s, w), spot(s + 1, w), spot(s + 1, -w), deck - 0.012, s, s + 1, w * 2, tones[Math.round(s + 9) % 5])
    for (const s of [far * 0.38, far * 0.8]) for (const side of [-1, 1]) post(spot(s, side * w), deck + 0.96, 0.11)
    for (const side of [-1, 1]) for (const high of [0.86, 0.46]) rope(spot(far * 0.38, side * w), spot(far * 0.8, side * w), deck + high)
  }
  // three steps down to the sand, on two cheeks of plank
  for (let i = 0; i < 3; i++) {
    const [s, y] = [FROM - 0.02 - i * 0.36, deck - 0.3 * (i + 1)]
    planks(along(s - 0.42, -half), along(s - 0.42, half), along(s, half), along(s, -half), y, 0, 0.42, JETTY.wide, tones[i])
  }
  if (detail.garden === 'whole') for (const side of [-1, 1]) post(along(FROM - 0.9, side * (half + 0.1)), sea + sand(edge(0) + 2) + 1.5, 0.11)
}
