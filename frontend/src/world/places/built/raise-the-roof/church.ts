import { ShapeUtils, Vector2 } from 'three'
import type { Point, Spot } from '../../kit/building/Faces'
import { offset } from '../../kit/building/Kit'
import { type Wall, wall } from '../../kit/building/Walls'
import { skyAt, sunny } from './land'
import { ARM, COURSES, cross, type Fine, FLOOR, FOOT, LEAN, REACH, STEPS } from './measures'
import { mix, noise, rough, smooth } from '../../kit/noise'
import type { Sheets, Tone } from './sheets'

type Profile = readonly (readonly [out: number, y: number])[]
const OUTLINE = cross(REACH, ARM)
/** How far out the wall stands at a height, as it leans in. */
const lean = (y: number) => -y / LEAN

/** The church itself, drawn in heights from its roof and set down `zero` above the map's nought. */
export function church(sheets: Sheets, zero: number, fine: Fine) {
  sheets.group = 'own church'
  const lit = (p: Point) => (fine ? 1 : mix(0.46, 1, sunny(p)))
  /** Lichen likes the west and the south, and the ledges that hold the wet. */
  const tone = ([u, y, v]: Point, facing: Spot, dark = 1): Tone => {
    const side = facing[0] < -0.5 ? 1 : facing[1] > 0.5 ? 0.86 : facing[1] < -0.5 ? 0.34 : 0.2
    const under = COURSES.reduce((most, at) => Math.max(most, smooth(1.5, 0.1, at - y) * (y < at ? 1 : 0)), smooth(1.3, 0.2, -y) * 0.9)
    const grows = side * (0.1 + 0.42 * under + 0.34 * noise(u / 1.9 + 3, y / 2.3, v / 1.9)) * mix(0.62, 1, smooth(FOOT, -5, y))
    const edge = Math.max(0.78, 1 - 0.3 * COURSES.reduce((most, at) => Math.max(most, y < at - 0.1 ? smooth(0.5, 0.12, at - y) : 0), 0))
    return [grows, skyAt(u, y, v) * dark * edge * lit([u + facing[0] * 0.05, y, v + facing[1] * 0.05]), 0.28 + 0.6 * noise(u * 1.3, 2, v * 1.3)]
  }
  const up = ([u, y, v]: Point): Point => [u, y + zero, v]

  /** A moulding or a step right round the cross, each side with edges of its own. */
  const round = (profile: Profile, { outline = OUTLINE, leans = true, lichen = 0, dark = 1 }: { outline?: readonly Spot[]; leans?: boolean; lichen?: number; dark?: number } = {}) => {
    const rings = profile.map(([out, y]) => offset(outline, out + (leans ? lean(y) : 0)))
    for (let k = 1; k < profile.length; k++) outline.forEach((_, i) => {
      const j = (i + 1) % outline.length
      const { facing } = wall(outline[i], outline[j])
      const [a, b] = [rings[k - 1], rings[k]]
      const pieces = fine > 1 ? 6 : 2
      sheets.net('hewn', 2, pieces + 1, (row, column) => {
        const [ring, y] = [row ? b : a, profile[k - 1 + row][1]]
        const t = 1 - column / pieces
        return up([mix(ring[i][0], ring[j][0], t), y, mix(ring[i][1], ring[j][1], t)])
      }, (_row, _column, [u, y, v]) => {
        const made = tone([u, y - zero, v], facing)
        return [Math.max(made[0], lichen * noise(u * 1.4, 3, v * 1.4)), made[1] * dark, made[2]]
      })
    })
  }

  // twelve walls, each with a window above and a blind one or a door below
  OUTLINE.forEach((from, i) => {
    const W = wall(from, OUTLINE[(i + 1) % OUTLINE.length])
    const door = W.facing[0] < -0.5
    const main = door && W.length > 4
    const low: Hole = door ? { w: 1.2, y0: FOOT, y1: FOOT + 2.4 } : { w: 0.9, y0: -9.5, y1: -8 }
    const high: Hole = { w: 0.86, y0: -4.5, y1: -3 }
    // as it leans, a wall grows broader downwards at an outer corner and narrower at an inner one
    const [toRight, toLeft] = [i, i + 1].map((n) => (n % 3 === 2 ? -1 : 1))
    const at = (right: number, y: number, out = 0): Point => {
      const share = right / (W.length / 2)
      const wider = Math.sign(share) * Math.min(1, Math.abs(share)) ** 3 * (share > 0 ? toRight : toLeft) * lean(y)
      return up(W.at(W.length / 2 - right - wider, y, out + lean(y)))
    }
    const paint = (dark = 1) => (_: number, __: number, [u, y, v]: Point) => tone([u, y - zero, v], W.facing, dark)
    face(sheets, W, [low, high], at, paint(), fine)
    upper(sheets, high, at, paint, fine)
    if (door) doorway(sheets, low, at, paint, main, fine)
    else blind(sheets, low, at, paint, fine)
  })
  for (const y of COURSES) round(fine > 1 ? [[-0.02, y - 0.3], [0.07, y - 0.24], [0.07, y - 0.12], [0.13, y - 0.08], [0.13, y - 0.01], [-0.02, y + 0.05]] : [[-0.02, y - 0.3], [0.12, y - 0.1], [0.12, y], [-0.02, y + 0.03]], { lichen: 0.34 })
  // a plain band on top, and the steps it all stands on
  round([[-0.01, -0.62], [0.06, -0.56], [0.06, 0], [0, 0.03]], { lichen: 0.34 })
  STEPS.forEach((top, i) => round([[0.4 * (i + 1), top - 0.35], [0.4 * (i + 1) - 0.02, top - 0.03], [0.4 * (i + 1) - 0.06, top], [0.4 * i - 0.06, top + 0.01]], { leans: false, dark: 0.78 }))
  round([[2.1, FLOOR - 0.15], [1.75, FLOOR + 0.1], [1.5, -11.62], [1.2, -11.53]], { leans: false, dark: 0.7 })
  roof(sheets, up, fine)
}

interface Hole { w: number; y0: number; y1: number }
type At = (right: number, y: number, out?: number) => Point
type Paint = (dark?: number) => (row: number, column: number, at: Point) => Tone

/** One wall with its holes left open, a little uneven as hands leave it. */
function face(sheets: Sheets, W: Wall, holes: readonly Hole[], at: At, paint: ReturnType<Paint>, fine: Fine) {
  const half = W.length / 2
  const spread = (a: number, b: number, step: number) => {
    const n = Math.max(1, Math.round((b - a) / step))
    return Array.from({ length: n }, (_, i) => mix(a, b, i / n))
  }
  const step = [1.4, 1.1, 0.42, 0.3][fine]
  const edges = [...new Set(holes.flatMap(({ w }) => [-w / 2, w / 2]))].sort((a, b) => a - b)
  const across = [-half, ...edges, half].flatMap((a, i, all) => (i < all.length - 1 ? spread(a, all[i + 1], step) : [half]))
  const levels = [FOOT - 0.02, ...holes.flatMap(({ y0, y1 }) => [y0, y1]), 0].sort((a, b) => a - b)
  const rows = levels.flatMap((a, i) => (i < levels.length - 1 ? (levels[i + 1] - a < 0.03 ? [] : spread(a, levels[i + 1], step)) : [0]))
  const open = (x: number, y: number) => holes.some(({ w, y0, y1 }) => Math.abs(x) < w / 2 && y > y0 && y < y1)
  sheets.net('hewn', rows.length, across.length, (i, j) => {
    const [x, y] = [across[j], rows[i]]
    const free = Math.min(half - Math.abs(x), ...holes.map(({ w, y0, y1 }) => Math.hypot(Math.max(0, Math.abs(x) - w / 2), Math.max(0, y0 - y, y - y1))))
    return at(x, y, fine > 1 ? rough(W.spot(half - x)[0] * 1.1 + 3, y * 0.9, W.spot(half - x)[1] * 1.1, 3) * 0.09 * smooth(0, 0.5, free) : 0)
  }, paint, { skip: (i, j) => open((across[j] + across[j + 1]) / 2, (rows[i] + rows[i + 1]) / 2) })
}

/** The sides of a hole from one depth to another. Its outline runs clockwise as seen from in front. */
function depth(sheets: Sheets, outline: readonly Spot[], at: At, from: number, to: number, paint: ReturnType<Paint>, closed = true) {
  outline.forEach(([x, y], i) => {
    if (!closed && i === outline.length - 1) return
    const [p, q] = outline[(i + 1) % outline.length]
    sheets.net('hewn', 2, 2, (row, column) => (column ? at(p, q, row ? to : from) : at(x, y, row ? to : from)), paint)
  })
}
const box = (x0: number, y0: number, x1: number, y1: number): Spot[] => [[x0, y0], [x0, y1], [x1, y1], [x1, y0]]

/** A flat slab with holes in it, seen from in front. */
function slab(sheets: Sheets, outline: readonly Spot[], holes: readonly (readonly Spot[])[], at: At, out: number, paint: ReturnType<Paint>) {
  const all = [outline, ...holes].flat()
  const flat = (ring: readonly Spot[]) => ring.map(([x, y]) => new Vector2(x, y))
  for (const [a, b, c] of ShapeUtils.triangulateShape(flat(outline), holes.map(flat))) {
    const [p, q, r] = [a, b, c].map((n) => all[n])
    const turns = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])
    const corners = turns > 0 ? [p, q, r] : [p, r, q]
    sheets.net('hewn', 2, 2, (i, j) => { // a triangle is a net whose upper corners meet
      const [x, y] = i ? corners[2] : corners[j]
      return at(x, y, out)
    }, paint)
  }
}

/** A block standing out from a wall: a beam's end, a lintel, the post of a frame. */
function block(sheets: Sheets, at: At, [x0, y0, x1, y1]: readonly [number, number, number, number], inner: number, outer: number, paint: ReturnType<Paint>, finish = 'hewn') {
  const side = (a: Point, b: Point, c: Point, d: Point) => sheets.net(finish, 2, 2, (i, j) => (i ? (j ? c : d) : j ? b : a), paint)
  side(at(x0, y0, outer), at(x1, y0, outer), at(x1, y1, outer), at(x0, y1, outer))
  side(at(x0, y0, inner), at(x0, y0, outer), at(x0, y1, outer), at(x0, y1, inner))
  side(at(x1, y0, outer), at(x1, y0, inner), at(x1, y1, inner), at(x1, y1, outer))
  side(at(x0, y1, outer), at(x1, y1, outer), at(x1, y1, inner), at(x0, y1, inner))
  side(at(x0, y0, inner), at(x1, y0, inner), at(x1, y0, outer), at(x0, y0, outer))
}

/** An upper window: a pointed head on a narrow neck, a cross in it, and two curling leaves above. */
function upper(sheets: Sheets, { w, y0, y1 }: Hole, at: At, paint: Paint, fine: Fine) {
  const back = -0.1
  depth(sheets, box(-w / 2, y0, w / 2, y1), at, 0, back, paint(0.7))
  const [foot, neck, top] = [y0 + 0.14, y0 + 0.74, y1 - 0.1]
  const steps = fine > 1 ? 7 : 3
  // the right half of its head swells out from the neck and closes in a point, like a flame
  const head = Array.from({ length: steps }, (_, i): Spot => {
    const t = (i + 0.5) / steps
    return [0.15 + 0.17 * Math.sin(Math.PI * Math.min(1, t * 1.12) ** 0.8) - 0.15 * t ** 2.2, neck + (top - neck) * t]
  })
  const right: Spot[] = [[0.2, foot], [0.2, neck - 0.04], [0.15, neck], ...head, [0, top]]
  const hole: Spot[] = [...right.slice(0, -1).map(([x, y]): Spot => [-x, y]), [0, top], ...right.slice(0, -1).toReversed()]
  slab(sheets, box(-w / 2, y0, w / 2, y1), [hole], at, back, paint(0.92))
  depth(sheets, hole, at, back, -0.62, paint(0.4))
  slab(sheets, hole, [], at, -0.62, paint(0.03))
  // the cross stands in the opening
  const middle = mix(neck, top, 0.42)
  block(sheets, at, [-0.035, foot, 0.035, top - 0.04], -0.32, -0.2, paint(0.72))
  block(sheets, at, [-0.25, middle - 0.035, 0.25, middle + 0.035], -0.32, -0.2, paint(0.72))
  if (fine < 2) return
  for (const side of [-1, 1]) { // leaves that curl away from the point
    const curl = Array.from({ length: 11 }, (_, i): Point => {
      const t = i / 10
      const r = 0.2 * (1 - t * 0.72)
      const a = -2.2 + t * 6.4
      return at(side * (0.27 + Math.cos(a) * r), y1 + 0.2 + Math.sin(a) * r, 0.015)
    })
    sheets.limb('hewn', [at(side * 0.02, y1 + 0.02, 0.01), ...curl], [0.035, 0.05, 0.05, 0.045, 0.045, 0.04, 0.04, 0.035, 0.035, 0.03, 0.03, 0.03], paint(), fine > 2 ? 6 : 5)
  }
  sheets.limb('hewn', [at(0, y1 + 0.02, 0), at(0, y1 + 0.3, 0.02), at(0, y1 + 0.42, 0)], [0.05, 0.06, 0.02], paint(), 5)
}

/** The square ends of four beams at the corners of a frame, as the builders in wood had them long before. */
function beamEnds(sheets: Sheets, at: At, wide: number, y0: number, y1: number, size: number, out: number, paint: Paint) {
  for (const x of [-1, 1]) for (const y of [y0, y1]) block(sheets, at, [x * wide - size / 2, y - size / 2, x * wide + size / 2, y + size / 2], -0.05, out, paint())
}

/** A lower window: a sunk square that opens nowhere, in its frame. */
function blind(sheets: Sheets, { w, y0, y1 }: Hole, at: At, paint: Paint, fine: Fine) {
  depth(sheets, box(-w / 2, y0, w / 2, y1), at, 0, -0.34, paint(0.6))
  slab(sheets, box(-w / 2, y0, w / 2, y1), [], at, -0.34, paint(0.62))
  const [outer, inner] = [w / 2 + 0.2, w / 2 - 0.02]
  for (const [x0, a, x1, b] of [[-outer, y0 - 0.1, -inner, y1 + 0.1], [inner, y0 - 0.1, outer, y1 + 0.1], [-outer, y1 - 0.02, outer, y1 + 0.2], [-outer, y0 - 0.2, outer, y0 + 0.02]] as const) block(sheets, at, [x0, a, x1, b], -0.05, 0.07, paint())
  beamEnds(sheets, at, w / 2 + 0.12, y0 - 0.08, y1 + 0.08, 0.26, 0.17, paint)
  if (fine > 1) block(sheets, at, [-0.05, y0, 0.05, y1], -0.34, -0.26, paint(0.7))
}

/** A door of old planks in its frame. The main one stands in a deep jamb, with steps before it. */
function doorway(sheets: Sheets, { w, y0, y1 }: Hole, at: At, paint: Paint, main: boolean, fine: Fine) {
  const out = main ? 0.9 : 0
  depth(sheets, [[-w / 2, y0], [-w / 2, y1], [w / 2, y1], [w / 2, y0]], at, out, -0.5, paint(0.55), false)
  const posts = main ? 0.55 : 0.3
  for (const side of [-1, 1]) block(sheets, at, side < 0 ? [-w / 2 - posts, y0, -w / 2, y1 + 0.02] : [w / 2, y0, w / 2 + posts, y1 + 0.02], -0.05, out + 0.06, paint())
  block(sheets, at, [-w / 2 - posts - 0.05, y1, w / 2 + posts + 0.05, y1 + 0.42], -0.05, out + 0.1, paint())
  if (main) block(sheets, at, [-w / 2 - posts - 0.16, y1 + 0.42, w / 2 + posts + 0.16, y1 + 0.58], -0.05, out + 0.18, paint())
  beamEnds(sheets, at, w / 2 + posts * 0.5, y0 + 0.5, y1 + 0.18, 0.36, out + 0.24, paint)
  const planks = fine > 1 ? 7 : 4
  for (let i = 0; i < planks; i++) { // no two planks are of one age
    const [a, b] = [-w / 2 + w * i / planks, -w / 2 + w * (i + 1) / planks - 0.012]
    const by = 0.085 + 0.05 * noise(i * 3.1, 1, y0)
    block(sheets, at, [a, y0, b, y1], -0.5, -0.4 + 0.012 * (i % 2), () => [by * 1.16, by, by * 0.8], 'soft')
  }
  for (const y of [y0 + 0.5, y1 - 0.45]) block(sheets, at, [-w / 2 + 0.05, y, w / 2 - 0.05, y + 0.14], -0.42, -0.35, () => [0.075, 0.062, 0.05], 'soft')
  if (!main) return
  const [steps, drop] = [7, (y0 - FLOOR) / 7]
  for (let i = 0; i < steps; i++) { // worn hollow in the middle
    const [top, far] = [y0 - i * drop, out + 0.5 + i * 0.36]
    const columns = fine > 1 ? 9 : 3
    const hollow = (x: number) => -0.05 * Math.exp(-((x / 0.5) ** 2))
    const on = (j: number) => -1.5 + 3 * j / (columns - 1)
    sheets.net('hewn', 2, columns, (row, j) => at(on(j), top + hollow(on(j)), row ? -0.1 : far), paint())
    sheets.net('hewn', 2, columns, (row, j) => at(on(j), row ? top + hollow(on(j)) : FLOOR - 0.1, far), paint(0.86))
    for (const side of [-1, 1]) sheets.net('hewn', 2, 2, (row, j) => at(side * 1.5, row ? top : FLOOR - 0.1, (side > 0) === (j > 0) ? 0 : far), paint(0.8))
  }
}

/** How far in from the edge each of the three begins and ends. */
const BANDS = [[0, 0.5], [0.92, 1.42], [1.84, 2.6]] as const
/** Three crosses, one within another, raised from a flat roof that falls a little to its spouts. */
function roof(sheets: Sheets, up: (p: Point) => Point, fine: Fine) {
  // bands of one width with gaps of one width; what is left within the last of them is the cross at the heart of it
  const deep = -0.26
  const top = (by: number) => (_r: number, _c: number, [u, , v]: Point): Tone => [0.03 + 0.05 * noise(u * 1.7, 5, v * 1.7), by, 0]
  const ring = (a: readonly [number, number], b: readonly [number, number], paint: ReturnType<typeof top>) => {
    const [from, to] = [a, b].map(([inwards]) => offset(OUTLINE, -inwards))
    OUTLINE.forEach((_, i) => {
      const j = (i + 1) % OUTLINE.length
      const pieces = fine > 1 ? 5 : 1
      sheets.net('hewn', 2, pieces + 1, (row, column) => {
        const [ring, y] = row ? [to, b[1]] : [from, a[1]]
        const t = 1 - column / pieces
        return up([mix(ring[i][0], ring[j][0], t), y, mix(ring[i][1], ring[j][1], t)])
      }, paint)
    })
  }
  BANDS.forEach(([outer, inner]) => {
    if (outer) ring([outer, deep], [outer + 0.03, 0], top(0.62))
    ring([outer && outer + 0.03, 0], [inner < ARM ? inner - 0.03 : ARM - 1e-3, 0.02], top(1.12))
    if (inner < ARM) ring([inner - 0.03, 0.02], [inner, deep], top(0.62))
  })
  // the sunk floor between them, darker where the wet stays
  const floor = (reach: number, arm: number) => {
    const n = fine > 1 ? 14 : 4
    const net = (u0: number, v0: number, u1: number, v1: number) => sheets.net('hewn', n, n, (i, j) => up([mix(u0, u1, j / (n - 1)), deep - 0.05 * Math.hypot(mix(u0, u1, j / (n - 1)), mix(v1, v0, i / (n - 1))) / 6, mix(v1, v0, i / (n - 1))]), (_i, _j, [u, , v]) => {
      const [a, b] = [Math.abs(u), Math.abs(v)]
      const edge = Math.min(Math.max(reach - a, 0), Math.max(reach - b, 0))
      return [0, 0.34 + 0.06 * smooth(0, 1, edge), 1]
    })
    net(-reach, -arm, reach, arm)
    net(-arm, -reach, arm, -arm)
    net(-arm, arm, arm, reach)
  }
  floor(REACH - 0.02, ARM - 0.02)
}
