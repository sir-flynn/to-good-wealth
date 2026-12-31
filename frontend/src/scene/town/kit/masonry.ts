// Larger pieces that public buildings share: arches, columns, domes, clocks, and plain halls to put them on.
import type { Bag, Point } from './bag'
import { COPPER, GILT, IRON, K, OPENING, PALE, bulb, ink, plain, type Ink } from './inks'
import { sidesOf, type Side } from './openings'
import { slope } from './roofs'

const WHOLE = [[0, 0], [1, 0], [1, 1], [0, 1]] as const

/** An opening on any surface: `p` turns metres across and up into a place. */
export function pane(bag: Bag, p: (u: number, v: number) => Point, wide: number, high: number, type: number, frame = '#efe4e2', id = 1) {
  if (!bag.shows(Math.min(wide, high))) return
  bag.quad(p(-wide / 2, 0), p(wide / 2, 0), p(wide / 2, high), p(-wide / 2, high), ink(K.window, frame, wide, high, id % 60, type), WHOLE)
}
export function clock(bag: Bag, p: (u: number, v: number) => Point, big: number, late = 0) {
  bag.quad(p(-big, -big), p(big, -big), p(big, big), p(-big, big), ink(K.clock, '#efe4e2', late), WHOLE)
}
/** Draws on each of the four faces of a square tower. */
export function fourFaces(half: number, each: (p: (u: number, y: number, out?: number) => Point, i: number) => void) {
  for (let i = 0; i < 4; i++) {
    const [s, c] = [[0, 1, 0, -1][i], [1, 0, -1, 0][i]]
    each((u, y, out = 0.06) => [u * c + (half + out) * s, y, (half + out) * c - u * s], i)
  }
}

/** A row of `n` arches on a wall, open beneath, from the ground up to `top`. */
export function arcade(bag: Bag, side: Side, n: number, top: number, by: Ink, stone: Ink, deep = 0.7, spring = top - 1.8) {
  const long = side.long / n
  const half = long / 2 - Math.min(0.4, long * 0.13)
  const rise = Math.min(half, top - spring - 0.3)
  const parts = bag.least > 0.6 ? 4 : 9
  for (let i = 0; i < n; i++) {
    const s0 = i * long
    const pier = long / 2 - half
    const point = (k: number): [number, number] => { const t = (k / parts) * Math.PI; return [s0 + long / 2 - Math.cos(t) * half, spring + Math.sin(t) * rise] }
    for (let k = 0; k < parts; k++) {
      const [[p, y], [q, w]] = [point(k), point(k + 1)]
      bag.quad(side.at(p, y), side.at(q, w), side.at(q, top), side.at(p, top), by, [[p, y], [q, w], [q, top], [p, top]])
      if (bag.shows(deep)) bag.quad(side.at(p, y, -deep), side.at(q, w, -deep), side.at(q, w), side.at(p, y), stone)
    }
    for (const [a, b] of [[s0, s0 + pier], [s0 + long - pier, s0 + long]]) bag.quad(side.at(a, -0.6), side.at(b, -0.6), side.at(b, top), side.at(a, top), stone, null, -0.6)
    if (bag.shows(deep)) {
      bag.quad(side.at(s0 + pier, -0.6), side.at(s0 + pier, -0.6, -deep), side.at(s0 + pier, spring, -deep), side.at(s0 + pier, spring), stone)
      bag.quad(side.at(s0 + long - pier, -0.6, -deep), side.at(s0 + long - pier, -0.6), side.at(s0 + long - pier, spring), side.at(s0 + long - pier, spring, -deep), stone)
    }
  }
}

export function column(bag: Bag, x: number, z: number, y0: number, y1: number, thick = 0.28, by: Ink = PALE) {
  bag.lathe(x, z, [[thick * 1.4, y0], [thick * 1.3, y0 + 0.25], [thick, y0 + 0.3], [thick * 0.85, y1 - 0.35], [thick * 1.4, y1 - 0.12], [thick * 1.4, y1]], by, 8)
}

/** A dome with a lantern on it. Returns the height of its top. */
export function dome(bag: Bag, x: number, z: number, radius: number, y: number, by: Ink = COPPER, { drum = radius * 0.5, lantern = radius * 0.24, lit = true, wall = PALE }: { drum?: number; lantern?: number; lit?: boolean; wall?: Ink } = {}) {
  const sides = 20
  bag.lathe(x, z, [[radius * 0.98, y - 0.3], [radius * 0.98, y + drum]], wall, sides)
  if (drum > 1.2) for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * Math.PI * 2
    pane(bag, (u, v) => [x + Math.sin(a) * (radius + 0.04) + Math.cos(a) * u, y + drum * 0.18 + v, z + Math.cos(a) * (radius + 0.04) - Math.sin(a) * u], Math.min(1.1, radius * 0.4), drum * 0.68, OPENING.arched, '#e2d5d4', i * 3 + radius)
  }
  bag.lathe(x, z, [[radius * 1.08, y + drum - 0.05], [radius * 1.08, y + drum + 0.2]], PALE, sides)
  const base = y + drum + 0.2
  const rows: [number, number][] = []
  const parts = bag.least > 0.6 ? 4 : 8
  for (let i = 0; i <= parts; i++) { const t = (i / parts) * 1.36; rows.push([radius * 1.02 * Math.cos(t), base + radius * 1.08 * Math.sin(t)]) }
  bag.lathe(x, z, rows, by, sides)
  const top = base + radius * 1.05
  bag.lathe(x, z, [[lantern, top - 0.1], [lantern, top + lantern * 2.2]], lit ? bulb(1.7, '#ffcf94') : PALE, 8)
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.2832; bag.rod([x + Math.sin(a) * lantern * 1.06, top - 0.1, z + Math.cos(a) * lantern * 1.06], [x + Math.sin(a) * lantern * 1.06, top + lantern * 2.2, z + Math.cos(a) * lantern * 1.06], 0.07, 0.07, PALE, 4) }
  bag.lathe(x, z, [[lantern * 1.4, top + lantern * 2.2], [lantern * 0.9, top + lantern * 3], [0.08, top + lantern * 3.8], [0.05, top + lantern * 5], [0, top + lantern * 5]], by, 10)
  bag.blob([x, top + lantern * 5, z], [0.16, 0.16, 0.16], GILT, undefined, 0, 0)
  bag.shadeRound(x, z, radius, y + drum + radius * 0.7)
  return top + lantern * 5
}

export interface HallLike { x0: number; x1: number; z0: number; z1: number; high: number; wall: Ink; roof: Ink; foot?: number; pitch?: number; gable?: 'front' | 'side' | 'hip'; info?: readonly [number, number, number, number]; over?: number }

/** Four walls and a roof. Its gables face front and back, or left and right, or it has none. Returns its sides and the height of its ridge. */
export function hall(bag: Bag, { x0, x1, z0, z1, high, wall, roof, foot = 1, pitch = 0.75, gable = 'front', info, over = 0.35 }: HallLike) {
  const sides = sidesOf(x0, x1, z0, z1)
  const by = info ? { ...wall, info } : { ...wall, info: [0, 0, wall.info[2], 0] as const }
  const [cx, cz] = [(x0 + x1) / 2, (z0 + z1) / 2]
  const edge = plain('#e2d5d4')
  const [halfWide, halfDeep] = [(x1 - x0) / 2, (z1 - z0) / 2]
  const up = (gable === 'front' ? halfWide : gable === 'side' ? halfDeep : Math.min(halfWide, halfDeep)) * pitch
  const [low, top] = [high - over * pitch, high + up]
  bag.as('walls', () => {
    for (const side of Object.values(sides)) bag.quad(side.at(0, -foot), side.at(side.long, -foot), side.at(side.long, high), side.at(0, high), by, null, -foot)
    const bare = { ...wall, info: [0, 0, wall.info[2], 0] as const }
    if (gable === 'front') { bag.triangle([x0, high, z1], [x1, high, z1], [cx, top, z1], bare); bag.triangle([x1, high, z0], [x0, high, z0], [cx, top, z0], bare) }
    if (gable === 'side') { bag.triangle([x0, high, z0], [x0, high, z1], [x0, top, cz], bare); bag.triangle([x1, high, z1], [x1, high, z0], [x1, top, cz], bare) }
  })
  bag.as('roof', () => {
    if (gable === 'front') {
      slope(bag, [x1 + over, low, z1 + over], [x1 + over, low, z0 - over], [cx, top, z0 - over], [cx, top, z1 + over], roof, edge)
      slope(bag, [x0 - over, low, z0 - over], [x0 - over, low, z1 + over], [cx, top, z1 + over], [cx, top, z0 - over], roof, edge)
    } else if (gable === 'side') {
      slope(bag, [x0 - over, low, z1 + over], [x1 + over, low, z1 + over], [x1 + over, top, cz], [x0 - over, top, cz], roof, edge)
      slope(bag, [x1 + over, low, z0 - over], [x0 - over, low, z0 - over], [x0 - over, top, cz], [x1 + over, top, cz], roof, edge)
    } else {
      const inset = Math.min(halfWide, halfDeep)
      const [m, n]: Point[] = halfWide >= halfDeep ? [[x0 + inset, top, cz], [x1 - inset, top, cz]] : [[cx, top, z1 - inset], [cx, top, z0 + inset]]
      const [a, b, c, d]: Point[] = [[x0 - over, low, z1 + over], [x1 + over, low, z1 + over], [x1 + over, low, z0 - over], [x0 - over, low, z0 - over]]
      if (halfWide >= halfDeep) { slope(bag, a, b, n, m, roof, edge); slope(bag, c, d, m, n, roof, edge); slope(bag, b, c, n, n, roof, edge); slope(bag, d, a, m, m, roof, edge) } else { slope(bag, a, b, m, m, roof, edge); slope(bag, c, d, n, n, roof, edge); slope(bag, b, c, n, m, roof, edge); slope(bag, d, a, m, n, roof, edge) }
    }
  })
  bag.shade(x0 - 0.1, x1 + 0.1, z0 - 0.1, z1 + 0.1, high)
  if (gable === 'front') bag.shade(cx - halfWide * 0.45, cx + halfWide * 0.45, z0, z1, (high + top) / 2 + 0.2)
  else bag.shade(x0 + (gable === 'hip' ? halfDeep * 0.6 : 0), x1 - (gable === 'hip' ? halfDeep * 0.6 : 0), cz - halfDeep * 0.45, cz + halfDeep * 0.45, (high + top) / 2 + 0.2)
  return { sides, top }
}

/** A square clock tower or bell tower. Returns the height of its top. */
export function tower(bag: Bag, x: number, z: number, half: number, high: number, by: Ink, { cap, clocks = true, late = 0, belfry = true, foot = 1.5, capKind = 'spire' }: { cap: Ink; clocks?: boolean; late?: number; belfry?: boolean; foot?: number; capKind?: 'spire' | 'dome' | 'pyramid' | 'crown' }) {
  let top = high
  bag.at(x, 0, z, 0, () => {
    bag.as('walls', () => bag.box([-half, half], [-foot, high], [-half, half], by, 'tb'))
    for (const y of [high * 0.55, high]) bag.box([-half - 0.16, half + 0.16], [y - 0.16, y + 0.12], [-half - 0.16, half + 0.16], PALE, '')
    fourFaces(half, (p, i) => {
      if (belfry) pane(bag, (u, v) => p(u, high - half * 1.75 + v), half * 0.95, half * 1.55, OPENING.arched, '#cbbcc0', i * 5 + high)
      if (clocks) clock(bag, (u, v) => p(u, high * (belfry ? 0.55 : 0.8) + half * (belfry ? 0.95 : 0) + v, 0.09), half * 0.62, late)
      pane(bag, (u, v) => p(u, high * 0.22 + v), 0.7, 1.4, OPENING.arched, '#cbbcc0', i * 7 + high)
    })
    bag.as('roof', () => {
      if (capKind === 'spire') { bag.lathe(0, 0, [[half * 1.42, high + 0.1], [half * 0.9, high + half], [0.1, high + half * 5]], cap, 8, Math.PI / 8); top = high + half * 5 }
      if (capKind === 'pyramid') { bag.lathe(0, 0, [[half * 1.6, high + 0.1], [0.06, high + half * 2.3]], cap, 4, Math.PI / 4); top = high + half * 2.3 }
      if (capKind === 'dome') { bag.lathe(0, 0, [[half * 1.05, high + 0.1], [half * 1.08, high + half * 0.5], [half, high + half * 0.95], [half * 0.7, high + half * 1.4], [half * 0.3, high + half * 1.7], [0.3, high + half * 1.8], [0.3, high + half * 2.3], [0, high + half * 3]], cap, 12); top = high + half * 3 }
      if (capKind === 'crown') {
        for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) bag.lathe(u * half * 0.86, v * half * 0.86, [[half * 0.18, high], [half * 0.18, high + half * 0.9], [0, high + half * 1.7]], by, 6)
        bag.lathe(0, 0, [[half * 0.62, high], [half * 0.62, high + half * 1.1]], bulb(1.4, '#ffcf94'), 8)
        for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.2832; bag.rod([Math.sin(a) * half * 0.66, high, Math.cos(a) * half * 0.66], [Math.sin(a) * half * 0.66, high + half * 1.1, Math.cos(a) * half * 0.66], 0.09, 0.09, PALE, 4) }
        bag.lathe(0, 0, [[half * 0.85, high + half * 1.1], [half * 0.6, high + half * 1.8], [half * 0.18, high + half * 2.6], [0.06, high + half * 3.8], [0, high + half * 3.8]], cap, 10)
        top = high + half * 3.8
      }
      bag.rod([0, top - 0.2, 0], [0, top + 1.3, 0], 0.05, 0.03, IRON, 4)
      bag.blob([0, top + 1.3, 0], [0.13, 0.13, 0.13], GILT, undefined, 0, 0)
    })
    bag.shade(-half, half, -half, half, high + half)
  })
  return top + 1.3
}

/** Battlements along the edges of a flat top. */
export function battlements(bag: Bag, x0: number, x1: number, z0: number, z1: number, y: number, by: Ink) {
  for (const [ux, uz, long, along] of [[x0, z1, x1 - x0, 1], [x0, z0, x1 - x0, 1], [x0, z0, z1 - z0, 0], [x1, z0, z1 - z0, 0]]) {
    for (let t = 0.4; t < long; t += 1.5) {
      const [x, z] = along ? [ux + t, uz] : [ux, uz + t]
      bag.box([x - 0.42, x + 0.42], [y, y + 0.95], [z - 0.42, z + 0.42], by)
    }
  }
}

export function steps(bag: Bag, x0: number, x1: number, z: number, high: number, by: Ink, count = Math.max(2, Math.round(high / 0.18))) {
  for (let i = 0; i < count; i++) bag.box([x0 - i * 0.1, x1 + i * 0.1], [-0.6, high * (1 - i / count)], [z, z + (i + 1) * 0.32], by)
}

/** A balustrade of stone along the edge of something. */
export function balustrade(bag: Bag, a: readonly [number, number], b: readonly [number, number], y: number, by: Ink = PALE) {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1])
  bag.at(a[0], y, a[1], Math.atan2(-(b[1] - a[1]), b[0] - a[0]), () => {
    bag.box([0, long], [0.8, 0.95], [-0.14, 0.14], by, '')
    bag.box([0, long], [0, 0.12], [-0.14, 0.14], by)
    if (bag.shows(0.35)) for (let u = 0.2; u < long; u += 0.42) bag.lathe(u, 0, [[0.05, 0.1], [0.1, 0.35], [0.05, 0.8]], by, 5)
    if (bag.shows(0.5)) for (let u = 0; u <= long + 0.01; u += Math.max(2.4, long / Math.max(1, Math.round(long / 3)))) bag.box([u - 0.17, u + 0.17], [0, 1.1], [-0.17, 0.17], by)
  })
}
