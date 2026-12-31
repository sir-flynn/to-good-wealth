import { type Kit, offset } from '../../kit/building/Kit'
import type { Opening, Wall } from '../../kit/building/Walls'
import { BAY, BUFF, EAVE, FOOT, HARL, LOW_EAVE, REVEAL, RUBBLE, side, under, WHITE, type Row, windowAt, LOW_FIRST, LOW_GROUND, LOW_DECK } from './measures'
import { type Above, type Below, dormers } from './roofs'

interface Dressing { quoins?: readonly [near: boolean, far: boolean]; string?: boolean; plinth?: boolean }

/** The mouldings every wall shares: a base of rubble, a band below the top windows, and dressed corners. */
export function dress(k: Kit, W: Wall, eave: number, { quoins = [true, true], string = true, plinth = true }: Dressing = {}) {
  if (plinth) k.block('rubble', W, -0.06, W.length + 0.06, FOOT, 0.75, -0.05, 0.07, RUBBLE, 'b')
  if (string) k.block('stone', W, -0.05, W.length + 0.05, eave - 3.12, eave - 2.9, -0.02, 0.06, BUFF)
  k.face('stone', W, 0, W.length, eave - 0.78, eave - 0.45, 0.02, '#a8947a')
  if (quoins[0]) k.quoin(W, 'near', 0.75, under(eave))
  if (quoins[1]) k.quoin(W, 'far', 0.75, under(eave))
}

/** A white rainwater pipe with its hopper. */
export function pipe(k: Kit, W: Wall, place: number, y0 = 0, y1 = under(EAVE)) {
  const s = W.along(place)
  k.group = 'stone'
  k.block('white', W, s - 0.06, s + 0.06, y0, y1, 0.02, 0.15, WHITE, 'b')
  k.block('white', W, s - 0.13, s + 0.13, y1 - 0.34, y1, 0.02, 0.24, WHITE)
}

/** A wall of the high part, with a moulding over each of its top windows. */
export function plain(k: Kit, W: Wall, openings: Opening[], { from = FOOT, ...dressing }: Dressing & { from?: number } = {}) {
  k.group = 'stone'
  k.front('harl', W, from, under(EAVE), openings, HARL)
  dress(k, W, EAVE, dressing)
  for (const { floor, w, s } of openings) if (floor === 2 && w > 0.8) k.block('stone', W, s - w / 2 - 0.2, s + w / 2 + 0.2, 12.02, 12.16, 0, 0.1, BUFF, 'b')
}

export interface Bay extends Row {
  /** How many windows the front of it has. */
  front?: number
  /** The width of those in its sides. */
  sw?: number
}
interface BayFinish {
  /** The height of a cornice over it. */
  cornice?: number
  /** Or of a pierced parapet. */
  parapet?: number
  /** How far in front of the wall it starts. */
  base?: number
  round?: boolean
}

/** Where a round bay turns: half of every other piece is a window. */
const ROUND = [0, 0.1, 0.17, 0.35, 0.41, 0.59, 0.65, 0.83, 0.9, 1]

/** A stone bay standing out from a wall: half its width there, half the width of its front, and how deep it is. */
export function bay(k: Kit, W: Wall, place: number, [half, front, deep]: readonly [number, number, number], y0: number, y1: number, rows: Bay[], { cornice = 0, parapet = 0, base = 0, round = false }: BayFinish = {}) {
  const s = W.along(place)
  const outline = round
    ? ROUND.map((f) => W.spot(s - Math.cos(f * Math.PI) * half, Math.sin(f * Math.PI) * deep - 0.03))
    : [W.spot(s - half, base - 0.05), W.spot(s - front, base + deep), W.spot(s + front, base + deep), W.spot(s + half, base - 0.05)]
  const edge = round ? 0.02 : null
  for (let i = 1; i < outline.length; i++) {
    const B = side(outline, i - 1)
    const inFront = round ? i === 5 : i === 2
    const blank = round && i !== 3 && i !== 7
    const openings = rows.flatMap((row) => {
      const count = inFront ? row.front ?? 1 : blank ? 0 : 1
      const w = inFront ? Math.min(row.w, B.length / count - (edge ?? 0.3)) : Math.min(row.sw ?? 0.9, B.length - (edge ?? 0.4))
      return Array.from({ length: w > 0.3 ? count : 0 }, (_, q): Opening => ({
        y0: row.y0, y1: row.y1, floor: row.floor, nx: w > 0.95 ? 3 : 2, ny: 4, sill: false, recess: 0.14, reveal: REVEAL, s: B.length * (q + 0.5) / count, w,
      }))
    })
    k.front('stone', B, y0, y1, openings, BAY)
  }
  for (const row of rows) k.sweep('stone', outline, [[0, row.y0 - 0.34], [0.1, row.y0 - 0.28], [0.1, row.y0 - 0.1], [0, row.y0 - 0.02]], BUFF, false)
  if (y0 < 0) k.sweep('rubble', outline, [[0.07, FOOT], [0.07, 0.7], [0, 0.76]], RUBBLE, false)
  if (cornice) {
    k.cornice(outline, cornice, { closed: false })
    k.cap('lead', offset(outline, 0.1, false), cornice + 0.22, '#6b6d72')
  }
  if (parapet) {
    k.sweep('stone', outline, [[0, y1 - 0.35], [0.12, y1 - 0.3], [0.34, y1 - 0.14], [0.38, y1], [0, y1 + 0.06]], BUFF, false)
    k.cap('lead', offset(outline, 0.02, false), y1 + 0.02, '#7d7f80')
    k.parapet(outline, y1 + 0.04, { h: parapet, inward: 0.08 })
  }
}

interface LowWall { /** Places with a window above but none below. */ skip?: readonly number[]; below?: Below[]; above?: Above[] }

/** A wall of the lower wings, two storeys and two rows of dormers. */
export function lowWall(k: Kit, W: Wall, places: readonly number[], { skip = [], below = [], above = [] }: LowWall = {}) {
  const openings = places.flatMap((place) => [windowAt(W, LOW_FIRST, place), ...(skip.includes(place) ? [] : [windowAt(W, LOW_GROUND, place)])])
  k.group = 'stone'
  k.front('harl', W, FOOT, under(LOW_EAVE), openings, HARL)
  dress(k, W, LOW_EAVE, { string: false })
  dormers(k, W, LOW_EAVE, below, above, LOW_DECK, 2)
  k.group = 'stone'
}
