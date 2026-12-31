import type { Spot } from '../../kit/building/Faces'
import { arc, type Kit } from '../../kit/building/Kit'
import { GLAZING, type Opening, wall } from '../../kit/building/Walls'
import { BAY, BUFF, FOOT, MIDDLE, REVEAL, ROTUNDA, ROTUNDA_RADIUS, side, TERRACE, TERRACE_RADIUS } from './measures'

const TOP = 5.35
const STEPS = 40
const HALF = 68 * Math.PI / 180

/** A spot on the round front, counted in steps from its east end. */
function at(step: number): Spot {
  const t = HALF - 2 * HALF * step / STEPS
  return [MIDDLE + Math.sin(t) * ROTUNDA_RADIUS, ROTUNDA[1] + Math.cos(t) * ROTUNDA_RADIUS]
}

/** The round room towards the garden, and the low rooms on either side of it. */
export function rotunda(k: Kit) {
  k.group = 'stone'
  for (const g of [1, -1]) besideIt(k, g)
  const outline = Array.from({ length: STEPS + 1 }, (_, i) => at(i))
  k.cap('lead', [...outline, [MIDDLE - 18.5, 91], [MIDDLE - 18.5, 87.9], [MIDDLE + 18.5, 87.9], [MIDDLE + 18.5, 91]], TOP + 0.2, '#85868a')
  // five groups of three tall windows, between piers of plain stone
  for (let i = 0; i < STEPS; i++) {
    const W = wall(outline[i], outline[i + 1])
    k.face('stone', W, 0, W.length, FOOT, 1.2, 0, BAY)
    k.face('stone', W, 0, W.length, 4.72, TOP, 0, BAY)
    if (i % 8 === 0 || i % 8 === 7) k.face('stone', W, 0, W.length, 1.2, 4.72, 0, BAY)
  }
  for (let group = 0; group < 5; group++) for (let q = 0; q < 3; q++) {
    const f = group * 8 + 1 + q * 2.05
    const W = wall(at(f), at(f + 1.9))
    k.opening(W, { s: W.length / 2, w: W.length, y0: 1.2, y1: 4.72, type: GLAZING.plate, nx: 1, ny: 2, floor: 0, sill: false, recess: 0.22, reveal: REVEAL })
    if (q === 2) continue
    const post = wall(at(f + 1.9), at(f + 2.05))
    k.block('stone', post, -0.1, post.length + 0.1, 1.2, 4.72, -0.22, 0.04, BAY, 'tb')
  }
  k.sweep('stone', outline, [[0.07, 0.95], [0.12, 1.0], [0.12, 1.16], [0, 1.2]], BUFF, false)
  k.sweep('stone', outline, [[0, TOP - 0.42], [0.1, TOP - 0.38], [0.1, TOP - 0.2], [0.44, TOP], [0.5, TOP + 0.2], [0, TOP + 0.28]], BUFF, false)
  k.parapet(outline, TOP + 0.26, { h: 1.0, piers: false, inward: 0.1 })
  terrace(k)
}

/** From a pavilion round to the bow, to the east for 1 and to the west for -1. */
function besideIt(k: Kit, g: number) {
  const east: Spot[] = [[18.6, 91.9], [16.95, 91.9], [16.95, 94.8], [11.9, 94.8], [11.9, 95.5]]
  const outline = east.map(([u, v]): Spot => [MIDDLE + g * u, v])
  if (g < 0) outline.reverse()
  for (let i = 1; i < outline.length; i++) {
    const W = side(outline, i - 1)
    const openings: Opening[] = Math.abs(W.way[0]) <= 0.9 ? []
      : W.length > 3 ? [{ s: W.length / 2 + 0.35 * g, w: 2.75, y0: 0.15, y1: 4.45, type: GLAZING.greenFrame, nx: 3, ny: 4, floor: 0, sill: false }]
        : [{ s: W.length / 2 + 0.1 * g, w: 0.9, y0: 1.2, y1: 4.35, type: GLAZING.plate, nx: 1, ny: 2, floor: 0, sill: false }]
    k.front('stone', W, FOOT, TOP, openings, BAY)
  }
  k.sweep('stone', outline, [[0, TOP - 0.5], [0.1, TOP - 0.45], [0.1, TOP - 0.28], [0.4, TOP - 0.05], [0.44, TOP + 0.15], [0, TOP + 0.22]], BUFF, false)
  k.parapet(outline, TOP + 0.2, { h: 0.78, style: null, piers: false, inward: 0.1 })
}

/** A terrace and its low wall of balusters, open in the middle for the steps. */
function terrace(k: Kit) {
  const ring = (from: number, to: number, steps: number, radius = TERRACE_RADIUS) => arc(ROTUNDA, radius, from * Math.PI / 180, to * Math.PI / 180, steps)
  const floor = ring(62, -62, 24)
  k.cap('stone', [...floor, [MIDDLE - 16.5, 95], [MIDDLE + 16.5, 95]], TERRACE, '#9a9186')
  k.sweep('stone', floor, [[0, FOOT], [0, TERRACE]], '#8b8072', false)
  k.parapet(ring(60, 20, 7), 0.1, { style: 'baluster', h: 1.0 })
  k.parapet(ring(-20, -60, 7), 0.1, { style: 'baluster', h: 1.0 })
  for (let i = 0; i < 3; i++) {
    const step = ring(19, -19, 8, TERRACE_RADIUS + 0.4 + (2 - i) * 0.42)
    const y = -0.26 + i * 0.13
    k.cap('stone', [...step, ...ring(-19, 19, 8, TERRACE_RADIUS - 0.2)], y, '#a39a8d')
    k.sweep('stone', step, [[0, FOOT], [0, y]], '#7f766a', false)
  }
}
