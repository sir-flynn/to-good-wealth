import type { Point, Spot } from '../../kit/building/Faces'
import { rail } from '../../kit/building/classical'
import { offset } from '../../kit/building/Kit'
import type { Work } from '../kind'
import { fence, level } from './hall'
import { DECK, DECK_RING, finely, quay, STAIRS, UNDER } from './measures'
import { type At, Solid } from './Solid'

const [STONE, EDGE, DARK] = ['#a7a6a1', '#a8a59b', '#4b4d4e']
const THICK = 0.9
const mix = ([a, b]: Spot, [c, d]: Spot, t: number): Spot => [a + (c - a) * t, b + (d - b) * t]

/** Where the great stair in the west begins: the two sides of the deck it runs along, and how far along each. */
const WEST_TOP: Spot[] = (() => {
  const [a, corner, b] = [DECK_RING[5], DECK_RING[6], DECK_RING[7]]
  return [mix(a, corner, 0.44), corner, mix(corner, b, 0.44)]
})()
const SOUTH_TOP: Spot[] = [mix(DECK_RING[3], DECK_RING[4], 0.25), mix(DECK_RING[3], DECK_RING[4], 0.75)]
const NORTH_TOP: Spot[] = [quay(STAIRS.top, STAIRS.from), quay(STAIRS.top, STAIRS.to)]
export const STEPS = 34

/** Wide steps that spread as they come down. Every third is a deep one to sit on, but for a way to walk at either side. */
function stair(s: Solid, top: readonly Spot[], foot: readonly Spot[], walk: readonly (readonly [number, number])[], fine: boolean) {
  const drop = DECK / STEPS
  /** A spot so far down and so far across. */
  const spot = (down: number, across: number): Spot => {
    const line = top.map((each, i) => mix(each, foot[i], down / STEPS))
    const n = line.length - 1
    const i = Math.min(n - 1, Math.floor(across * n))
    return mix(line[i], line[i + 1], across * n - i)
  }
  const flight = (from: number, to: number, each: number) => {
    const cuts = [from, ...(top.length > 2 && from < 0.5 && to > 0.5 ? [0.5] : []), to]
    for (let c = 0; c + 1 < cuts.length; c++) for (let n = 0; n < STEPS; n += each) {
      const [a0, b0] = [spot(n, cuts[c]), spot(n, cuts[c + 1])]
      const last = Math.min(STEPS, n + each)
      const [a1, b1] = [spot(last, cuts[c]), spot(last, cuts[c + 1])]
      const [y, low] = [DECK - n * drop, DECK - last * drop]
      const long = Math.hypot(b0[0] - a0[0], b0[1] - a0[1])
      const deep = Math.hypot(a1[0] - a0[0], a1[1] - a0[1])
      const tone = each > 1 ? '#d3d0c7' : n % 2 ? '#cac7bd' : '#d0cdc3'
      s.sheet('concrete', [[a1[0], y, a1[1]], [a0[0], y, a0[1]], [b0[0], y, b0[1]], [b1[0], y, b1[1]]], [[0, deep], [0, 0], [long, 0], [long, deep]], tone)
      s.sheet('concrete', [[b1[0], low, b1[1]], [a1[0], low, a1[1]], [a1[0], y, a1[1]], [b1[0], y, b1[1]]], [[long, low], [0, low], [0, y], [long, y]], '#a3a096')
      // the shade at the foot of each
      const near = ([u, v]: Spot, [p, q]: Spot): Spot => [u + (u - p) / deep * 0.01, v + (v - q) / deep * 0.01]
      const [a2, b2] = [near(a1, a0), near(b1, b0)]
      if (last < STEPS) s.sheet('concrete', [[b2[0], low, b2[1]], [a2[0], low, a2[1]], [a2[0], low + 0.05, a2[1]], [b2[0], low + 0.05, b2[1]]], [[long, 0], [0, 0], [0, 0.05], [long, 0.05]], '#66645e')
      if (each > 1 && fine && long > 7) { // oak to sit on, here and there, which reaches a little over the edge
        const [from, to] = [[0.08, 0.34], [0.52, 0.86], [0.3, 0.6], [0.66, 0.94], [0.04, 0.26]][(n / 3 * 2 + c) % 5]
        const put = ([p, q]: Spot, [u, v]: Spot, t: number): Spot => [p + (u - p) * t, q + (v - q) * t]
        const [f0, f1] = [put(a0, b0, from), put(a1, b1, from)]
        const [t0, t1] = [put(a0, b0, to), put(a1, b1, to)]
        const over = (back: Spot, front: Spot, by: number) => put(back, front, by)
        const [p, q, r, e] = [over(f0, f1, 0.5), over(f0, f1, 1.06), over(t0, t1, 1.06), over(t0, t1, 0.5)]
        const wide = (to - from) * long
        s.sheet('boards', [[q[0], y + 0.05, q[1]], [p[0], y + 0.05, p[1]], [e[0], y + 0.05, e[1]], [r[0], y + 0.05, r[1]]], [[0, 0.57], [0, 0], [wide, 0], [wide, 0.57]], '#a8804f')
        s.sheet('boards', [[r[0], y - 0.05, r[1]], [q[0], y - 0.05, q[1]], [q[0], y + 0.05, q[1]], [r[0], y + 0.05, r[1]]], [[wide, 0.02], [0, 0.02], [0, 0.12], [wide, 0.12]], '#8f6a40')
      }
      if (each > 1) { // the ends of the deep steps, seen over the small ones beside them
        for (const [p, q, way] of [[a0, a1, 1], [b0, b1, -1]] as const) {
          const face: At[] = [[p[0], low, p[1]], [q[0], low, q[1]], [q[0], y, q[1]], [p[0], y, p[1]]]
          s.face('concrete', way > 0 ? face.reverse() : face, '#b3b0a6')
        }
      }
    }
  }
  let at = 0
  for (const [from, to] of walk) {
    if (from > at) flight(at, from, 3)
    flight(from, to, fine ? 1 : 2)
    at = to
  }
  if (at < 1) flight(at, 1, 3)
  for (const [side, way] of [[0, 1], [1, -1]] as const) { // a cheek at either end
    const [p, q] = [spot(0, side), spot(STEPS, side)]
    const beyond = (spotted: Spot, by: number): Spot => {
      const [c, d] = [spot(0, side), spot(0, 1 - side)]
      const long = Math.hypot(c[0] - d[0], c[1] - d[1])
      return [spotted[0] + (c[0] - d[0]) / long * by, spotted[1] + (c[1] - d[1]) / long * by]
    }
    const [p1, q1] = [beyond(p, 0.35), beyond(q, 0.35)]
    const wall = (a: Spot, b: Spot, turn: boolean) => {
      const face: At[] = [[a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], 0.25, b[1]], [a[0], DECK + 0.1, a[1]]]
      s.face('concrete', turn ? face : face.reverse(), '#b1aea4')
    }
    wall(p1, q1, way < 0)
    wall(p, q, way > 0)
    const cap: At[] = [[p[0], DECK + 0.1, p[1]], [q[0], 0.25, q[1]], [q1[0], 0.25, q1[1]], [p1[0], DECK + 0.1, p1[1]]]
    s.face('concrete', way < 0 ? cap : cap.reverse(), '#cbc8bf')
  }
}

/** The line of a railing on the deck, left open where the stairs begin. */
function railings({ k }: Work, fine: boolean) {
  const ring = offset(DECK_RING, -0.3)
  const gaps: [number, number, number][] = [] // side, and from where to where along it
  const along = (side: number, [u, v]: Spot) => {
    const [[a, b], [c, d]] = [DECK_RING[side], DECK_RING[(side + 1) % DECK_RING.length]]
    return ((u - a) * (c - a) + (v - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2)
  }
  gaps.push([1, ...NORTH_TOP.map((each) => along(1, each)).sort((a, b) => a - b) as [number, number]], [3, 0.25, 0.75], [5, 0.44, 1], [6, 0, 0.44])
  ring.forEach((a, side) => {
    const b = ring[(side + 1) % ring.length]
    let at = 0
    const piece = (from: number, to: number) => {
      if (to - from < 0.01) return
      const [p, q] = [mix(a, b, from), mix(a, b, to)]
      rail(k, [p, q], DECK, 1.2, '#7c8385')
      const [du, dv] = [(q[0] - p[0]), (q[1] - p[1])]
      const long = Math.hypot(du, dv)
      const [nu, nv] = [dv / long * 0.05, -du / long * 0.05]
      const put = ([u, v]: Spot, side: number, y: number): Point => [u + nu * side, y, v + nv * side]
      k.quad('steel', put(q, 1, DECK + 1.16), put(p, 1, DECK + 1.16), put(p, 1, DECK + 1.24), put(q, 1, DECK + 1.24), '#b9bfc0')
      k.quad('steel', put(q, 1, DECK + 1.24), put(p, 1, DECK + 1.24), put(p, -1, DECK + 1.24), put(q, -1, DECK + 1.24), '#c6cbcb')
      if (fine) k.quad('steel', put(p, -1, DECK + 1.16), put(q, -1, DECK + 1.16), put(q, -1, DECK + 1.24), put(p, -1, DECK + 1.24), '#b9bfc0')
    }
    for (const [, from, to] of gaps.filter(([on]) => on === side)) {
      piece(at, from)
      at = to
    }
    piece(at, 1)
  })
}

/** The concrete deck on its slanting columns, what stands in the dark under it, and the stairs. */
export function deck(work: Work) {
  const { to, k, random, detail, plant } = work
  const whole = finely(detail)
  const s = new Solid(finely(detail) ? 10 : 6)
  level(s, 'quaySlabs', DECK_RING, DECK, STONE)
  fence(s, 'concrete', DECK_RING, DECK - THICK, DECK, EDGE)
  level(s, 'concrete', DECK_RING, DECK - THICK, '#76766f', false)
  // a track to run along, all round the building, and round seats beside it
  const lane = (out: number, wide: number, colour: string) => {
    const [a, b] = [offset(DECK_RING, -out), offset(DECK_RING, -out - wide)]
    a.forEach(([u, v], i) => {
      const j = (i + 1) % a.length
      const points: At[] = [[u, DECK + 0.014, v], [b[i][0], DECK + 0.014, b[i][1]], [b[j][0], DECK + 0.014, b[j][1]], [a[j][0], DECK + 0.014, a[j][1]]]
      s.sheet('wool', points, points.map(([x, , z]) => [x, z] as const), colour)
    })
  }
  lane(1.5, 1.5, '#b9705a')
  lane(2.2, 0.08, '#e9e2cf')
  const ring = offset(DECK_RING, -4.3)
  for (const [i, t] of [[0, 0.1], [0, 0.93], [2, 0.3], [2, 0.66], [2, 0.9], [3, 0.5], [4, 0.1], [7, 0.3]] as const) {
    const [u, v] = mix(ring[i], ring[(i + 1) % ring.length], t)
    s.lathe('boards', [u, v], [[1.1, DECK], [1.15, DECK + 0.4], [1.1, DECK + 0.46], [0.5, DECK + 0.46]], '#a07c52', finely(detail) ? 16 : 8)
    s.lathe('concrete', [u, v], [[0.52, DECK + 0.46], [0.56, DECK + 0.85], [0.46, DECK + 0.85], [0.46, DECK + 0.78], [0, DECK + 0.78]], '#8f8c84', finely(detail) ? 14 : 7)
    plant('bush', [{ at: [u, v], high: 1.1, y: DECK + 0.7, wide: 0.62 }], 1)
  }
  // glazed rooms and doors far under it
  fence(s, 'warm', offset(UNDER, -0.6), 0, DECK - THICK, '#3b332a')
  fence(s, 'lead', UNDER, 3.4, DECK - THICK, DARK)
  const spread = (line: readonly Spot[], out: number, wide: number): Spot[] => {
    const [a, b] = [line[0], line[line.length - 1]]
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    const [p, q] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long]
    return line.map(([u, v], i) => {
      const aside = (i / (line.length - 1) * 2 - 1) * wide
      return [u + q * out + p * aside, v - p * out + q * aside]
    })
  }
  const doors = offset(UNDER, -0.5)
  doors.forEach(([u, v], i) => { // lit ways in, one every few steps
    const [p, q] = doors[(i + 1) % doors.length]
    const long = Math.hypot(p - u, q - v)
    const n = Math.round(long / 13)
    for (let m = 0; m < n; m++) {
      const [[a, b], [c, e]] = [mix([u, v], [p, q], (m + 0.5) / n - 2.3 / long), mix([u, v], [p, q], (m + 0.5) / n + 2.3 / long)]
      s.sheet('warm', [[c, 0, e], [a, 0, b], [a, 3.3, b], [c, 3.3, e]], [[4.6, 0], [0, 0], [0, 3.3], [4.6, 3.3]], m % 3 ? '#d8b274' : '#b9553e')
    }
  })
  // holds to climb by, up the side of the northern stairs
  const side = spread(NORTH_TOP, 0, 0.37)[0]
  if (finely(detail)) for (let i = 0; i < 44; i++) {
    const down = random() * 0.72
    const [a, b] = [side[0] + (quay(1, 0)[0] - quay(0, 0)[0]) * down * 13 - (quay(0, 1)[0]) * 2.2 * down, side[1] + (quay(1, 0)[1] - quay(0, 0)[1]) * down * 13 - quay(0, 1)[1] * 2.2 * down]
    s.ball('lacquer', [a, 0.3 + random() * Math.max(0.2, 4.9 * (1 - down) - 0.4), b], [0.13, 0.1, 0.13], ['#c8372d', '#e0a526', '#2f6fa8', '#3f8a5a', '#d77a94'][i % 5], 6)
  }
  offset(DECK_RING, -2.6).forEach(([u, v], i, ring) => {
    const [p, q] = ring[(i + 1) % ring.length]
    const long = Math.hypot(p - u, q - v)
    const n = Math.max(1, Math.round(long / 7.5))
    for (let m = 0; m < n; m++) {
      const [a, b] = mix([u, v], [p, q], (m + 0.3) / n)
      const lean = (m % 2 ? 1 : -1) * (0.5 + random() * 0.5)
      s.pipe('concrete', [[a - (p - u) / long * lean, -0.1, b - (q - v) / long * lean], [a + (p - u) / long * lean, DECK - THICK, b + (q - v) / long * lean]], 0.36, '#9c9a93')
    }
  })
  stair(s, NORTH_TOP, spread(NORTH_TOP, STAIRS.foot - STAIRS.top, 2.2), [[0, 0.16], [0.84, 1]], finely(detail))
  stair(s, WEST_TOP, spread(WEST_TOP, 15, 6), [[0, 0.1], [0.44, 0.56], [0.9, 1]], finely(detail))
  stair(s, SOUTH_TOP, spread(SOUTH_TOP, 13, 2), [[0, 0.3]], finely(detail))
  s.raise(to, 'own deck')
  const panes = new Solid()
  fence(panes, 'glassroof', UNDER, 0, 3.4, '#23282a', { foot: -0.55 })
  panes.raise(to, 'own glass below', { casts: false, receives: false })
  k.group = 'own railings'
  railings(work, whole)
}
