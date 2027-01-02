import type { Point, Spot } from '../../kit/building/Faces'
import { type Kit, offset } from '../../kit/building/Kit'
import { GLAZING, type Opening, wall } from '../../kit/building/Walls'
import { FOOT, LEAD, NEW_WING, side, SLATE } from './measures'

/** Two corners, the height of the eaves, and the height of the ridge with the way it runs, or a flat roof. */
type Shed = readonly [u0: number, v0: number, u1: number, v1: number, eave: number, ridge?: number, along?: 'u' | 'v', colour?: string]

/** The ballroom, the kitchens and the leisure club. Their heights come from the survey. They are plain, because no photograph shows them. */
const SHEDS: Shed[] = [
  [25.6, 26.5, 61.8, 69.8, 5.9], [34.5, 27.5, 47.6, 64.8, 7.6, 11], [8, -30, 24, 30.8, 6.6], [12, -30, 19, -3, 6.7, 9.5],
  [11.8, -1, 20, 4.4, 6.7, 9.8, 'u'], [11.8, 7.5, 20, 12.9, 6.7, 9.8, 'u'], [11.8, 15.5, 20, 20.9, 6.7, 9.8, 'u'],
  [24.2, -16, 44.4, 6.6, 10.2, 0, 'v', '#9a9386'], [23.5, -36, 71.3, -21.8, 9.2, 13.2, 'u'], [23, -36, 31, -15.6, 9.2, 13], [45, -9, 71.2, 12.5, 6.2],
  [53, -9, 62, 12.5, 6.4, 10.4], [64, -9, 71, 26, 6.2, 8.4], [25, 12, 65, 26.5, 5.4, 7.9, 'u'], [71.3, 5.2, 91.8, 15, 5, 7.6, 'u'], [71.3, 15.4, 91.8, 28, 4.8, 7.4, 'u'],
  [-22, -21, 8, -9.6, 4.6], [-26, -71, 42, -31, 5.1], [-63.4, -80.6, -26.4, -39, 5.6], [-52, -66, -12, -52, 6, 9.8, 'u'], [-63.4, -39, -53, -33.6, 5, 7.4],
  [-42, -42, -12, -33, 6, 8.3, 'u'], [-20, -52, -10, -21, 5.2],
]
const ROUND_SIDES = 16

export function behind(k: Kit) {
  k.group = 'back'
  for (const each of SHEDS) shed(k, each)
  const round = Array.from({ length: ROUND_SIDES }, (_, i): Spot => [-40.9 + Math.cos(i / 8 * Math.PI) * 5.3, -11.4 + Math.sin(i / 8 * Math.PI) * 5.3])
  round.forEach((_, i) => {
    const W = side(round, i)
    k.front('stone', W, FOOT, 4.6, [{ s: W.length / 2, w: 1.5, y0: 0.9, y1: 3.8, type: GLAZING.modern, nx: 1, ny: 1, floor: 0, sill: false }], '#a99c86')
  })
  k.cap('lead', round, 4.7, '#8b8d90')
}

function shed(k: Kit, [u0, v0, u1, v1, eave, ridge = 0, along = 'v', colour = '#8f897d']: Shed) {
  const outline: Spot[] = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]
  outline.forEach((_, i) => {
    const W = side(outline, i)
    const count = Math.floor(W.length / 4.2)
    const openings: Opening[] = []
    for (let q = 0; q < count; q++) for (let y = 1.1; y + 2.2 < eave; y += 3.1) openings.push({ s: (q + 0.5) * W.length / count, w: 1.3, y0: y, y1: y + 1.6, nx: 2, ny: 2, floor: Math.round(y / 3), recess: 0.12 })
    k.front('harl', W, FOOT, eave, openings, colour)
  })
  if (!ridge) {
    k.sweep('stone', outline, [[0, eave - 0.3], [0.12, eave - 0.2], [0.12, eave + 0.1], [-0.3, eave + 0.1]], '#8a8378')
    k.cap('lead', outline, eave, '#84868a')
    return
  }
  const down = along === 'v'
  const m = down ? (u0 + u1) / 2 : (v0 + v1) / 2
  const hip = Math.min((down ? u1 - u0 : v1 - v0) / 2, 4)
  const corners: Spot[] = down ? [[u0, v1], [u1, v1], [u1, v0], [u0, v0]] : [[u1, v1], [u1, v0], [u0, v0], [u0, v1]]
  const [a, b, c, d] = corners.map(([u, v]): Point => [u, eave, v])
  const [first, last]: Point[] = down ? [[m, ridge, v1 - hip], [m, ridge, v0 + hip]] : [[u1 - hip, ridge, m], [u0 + hip, ridge, m]]
  k.tri('slate', a, b, first, SLATE)
  k.quad('slate', b, c, last, first, SLATE)
  k.tri('slate', c, d, last, SLATE)
  k.quad('slate', d, a, first, last, SLATE)
}

/** The wing of 2002 to the west: buff walls, chimneys like fins, and four storeys on a curve. */
export function newWing(k: Kit) {
  k.group = 'stone'
  const WALL = '#b9ae99'
  const BAND = '#a59a85'
  const n = NEW_WING.length
  const modern = { nx: 1, ny: 2, type: GLAZING.modern, sill: false, reveal: WALL }
  for (let i = 0; i < n; i++) {
    const W = side(NEW_WING, i)
    const count = Math.max(1, Math.round(W.length / 2.9))
    const middles = Array.from({ length: count }, (_, q) => (q + 0.5) * W.length / count)
    const storeys = [[1, 3.4], [4.3, 6.1], [7.5, 9.3]]
    const windows = middles.flatMap((s) => storeys.flatMap(([y0, y1], floor) => [-0.55, 0.55].map((g) => ({ ...modern, s: s + g, w: 0.86, y0, y1, floor }))))
    const attic = middles.map((s) => ({ ...modern, s, w: W.length / count * 0.62, y0: 11.5, y1: 13.4, nx: 3, floor: 3 }))
    k.front('harl', W, FOOT, 11, windows, WALL)
    k.block('stone', W, 0, W.length, 3.75, 3.95, 0, 0.12, BAND)
    k.block('stone', W, 0, W.length, 10.75, 11.35, -0.2, 0.18, BAND)
    k.front('harl', wall(W.spot(0, -2.2), W.spot(W.length, -2.2)), 11, 13.8, attic, WALL)
    if (i >= 5 && i < n - 1) k.block('stone', W, -0.45, 0.45, 10.9, 16.6, -4.8, 0.05, '#a99f8b')
  }
  k.group = 'roof'
  k.sweep('slate', offset(NEW_WING, -2.2), [[0.7, 13.7], [-5.5, 15.9]], '#5b5a5c')
  k.cap('lead', offset(NEW_WING, -7.7), 15.9, LEAD)
  k.cap('lead', NEW_WING, 11.1, '#8e8c86')
}
