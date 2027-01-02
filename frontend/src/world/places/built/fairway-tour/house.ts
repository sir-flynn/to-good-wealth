import type { Point, Spot } from '../../kit/building/Faces'
import { soffit } from '../../kit/building/classical'
import type { Kit } from '../../kit/building/Kit'
import { GLAZING, type Opening, type Wall, wall } from '../../kit/building/Walls'
import type { Work } from '../kind'
import { core, crossed, frame, gable, holes, type Lights, pitched, sides, stack } from './masonry'
import { BALCONY, BOW, CLOCK, DRESSED, EAST, EAVES, GABLE, LEAD, LEDGE, LINK, MIDDLE, NORTH, PAINT, PARAPET, SLATE, SOUTH, STONE, WEST } from './measures'

const FOOT = -2.4
const IRON = '#1b1d1f'
/** The clock's bay and its twin on the south front stand a little forward, and the piece beside it back. */
const [FORWARD, BACK] = [WEST - 0.4, WEST + 0.5]
const SIDE = 15.9

/** A wall of blocks with all its windows, a plinth, and a ledge between its floors. */
function front(k: Kit, W: Wall, top: number, lights: readonly Lights[], { ledge = true, more = [] as Opening[], colour = STONE } = {}) {
  k.front('stone', W, FOOT, top, [...lights.flatMap(holes), ...more], colour)
  for (const each of lights) frame(k, W, each)
  k.block('ashlar', W, 0, W.length, 0.42, 0.56, -0.02, 0.09, DRESSED)
  if (ledge) k.block('ashlar', W, 0, W.length, LEDGE - 0.16, LEDGE + 0.1, -0.02, 0.15, DRESSED)
}

/** Long and short corner stones of the paler kind. */
function corner(k: Kit, W: Wall, end: 0 | 1, y0: number, y1: number) {
  for (let y = y0, long = true; y < y1 - 0.1; y += 0.42, long = !long) {
    const w = long ? 0.62 : 0.38
    k.face('ashlar', W, end ? W.length - w : 0, end ? W.length : w, y, Math.min(y1, y + 0.4), 0.025, DRESSED)
  }
}

/** The long wall with two bays under its balustrade, and the two glazed lanterns on the flat roof behind. */
function north(k: Kit, fine: boolean) {
  const W = wall([WEST, BOW], [WEST, NORTH])
  const bays = [3.55, 10.25]
  const [low, high] = [[0.9, 1.15, 0.9], [0.7, 0.96, 0.7]]
  front(k, W, PARAPET - 0.5, [
    { s: bays[0], y0: 1, y1: 3.75, widths: low, head: 'gable' },
    { s: bays[1], y0: 0.1, y1: 3.75, widths: low, head: 'gable', type: GLAZING.plate, sill: false },
    { s: 6.9, y0: 1.5, y1: 3.4, widths: [0.95] },
    ...bays.map((s): Lights => ({ s, y0: 5.75, y1: 8.1, widths: high, floor: 1 })), { s: 6.9, y0: 6, y1: 8, widths: [0.8], floor: 1 },
  ])
  if (fine) corner(k, W, 1, 0.56, PARAPET - 0.6)
  // the rest of this block: a plain north front of the same height, and its lead
  const N = wall([WEST, NORTH], [-1, NORTH])
  front(k, N, PARAPET - 0.5, [2.6, 7.2].flatMap((s): Lights[] => [{ s, y0: 1, y1: 3.5, widths: [0.75, 0.75] }, { s, y0: 5.8, y1: 8, widths: [0.75, 0.75], floor: 1 }]))
  if (fine) corner(k, N, 0, 0.56, PARAPET - 0.6)
  const edge: Spot[] = [[WEST, BOW], [WEST, NORTH], [-1, NORTH]]
  k.sweep('ashlar', edge, [[0, PARAPET - 0.55], [0.12, PARAPET - 0.5], [0.16, PARAPET - 0.26], [0.42, PARAPET - 0.16], [0.46, PARAPET], [-0.3, PARAPET + 0.02]], DRESSED, false)
  k.parapet(edge, PARAPET, { style: 'turned', h: 0.95, colour: DRESSED, finish: 'ashlar' })
  for (const s of [4.6, 9.2]) k.block('ashlar', W, s - 0.24, s + 0.24, PARAPET, PARAPET + 1, -0.24, 0.1, DRESSED)
  k.cap('seamed', [[WEST, NORTH], [0, NORTH], [0, BOW], [WEST, BOW]], PARAPET + 0.03, LEAD)
  for (const s of bays) lantern(k, [WEST + 4.2, BOW - s], fine)
}

/** A square room of glass on the roof, under four slopes of slate that come to a point. */
function lantern(k: Kit, [u, v]: Spot, fine: boolean) {
  const [half, sill, head, top] = [2.5, PARAPET + 1.05, PARAPET + 2.45, 13.1]
  const ring: Spot[] = [[u - half, v - half], [u + half, v - half], [u + half, v + half], [u - half, v + half]]
  for (const W of sides(ring)) {
    k.front('painted', W, PARAPET, head + 0.12, Array.from({ length: 5 }, (_, i): Opening => ({ s: 0.5 + (i + 0.5) * 0.8, w: 0.68, y0: sill, y1: head, nx: 1, ny: 1, type: GLAZING.plate, floor: 2, recess: 0.09, sill: false, reveal: PAINT })), PAINT)
  }
  k.sweep('painted', ring, [[0, head + 0.1], [0.34, head + 0.16], [0.36, head + 0.3], [0.1, head + 0.32]], PAINT)
  const r = half + 0.34
  const point: Point = [u, top, v]
  const eaves: Point[] = [[u - r, head + 0.3, v - r], [u - r, head + 0.3, v + r], [u + r, head + 0.3, v + r], [u + r, head + 0.3, v - r]]
  eaves.forEach((a, i) => k.tri('slate', a, eaves[(i + 1) % 4], point, SLATE))
  k.lathe('lead', u, v, [[0.3, top - 0.24], [0.16, top + 0.05], [0.24, top + 0.2], [0.06, top + 0.36], [0.03, top + 0.85], [0, top + 0.9]], LEAD, fine ? 8 : 5)
}

/** One tall sheet of glass in a white frame, with a bar across its middle. */
function sheet(k: Kit, W: Wall, s: number, w: number, y0: number, y1: number, out: number) {
  const [a, b, e, mid] = [s - w / 2, s + w / 2, 0.075, y0 + (y1 - y0) * 0.5]
  k.face('plate', W, a, b, y0, y1, out, '#39434b')
  for (const [p, q, y, z] of [[a, a + e, y0, y1], [b - e, b, y0, y1], [a, b, y0, y0 + e], [a, b, y1 - e, y1], [a, b, mid - 0.035, mid + 0.035]]) k.block('painted', W, p, q, y, z, out, out + 0.05, PAINT)
}

/** The bow's corners, from south to north, as far before the wall as it stands out. */
const BOWED: readonly Spot[] = [[4.2, 0], [3.6, 2], [2.25, 2.95], [-2.25, 2.95], [-3.6, 2], [-4.2, 0]]
const bowed = (by = 0): Spot[] => BOWED.map(([aside, out]): Spot => [WEST - out - (out ? by : 0), MIDDLE + aside + Math.sign(aside) * by])

/** Seven tall windows in a bow, the covered balcony on top of it, and the great gable on thin iron columns. */
function bow(k: Kit, { flowers, whole }: Work, fine: boolean) {
  const line = bowed()
  const posts = [0.85, 4.25]
  line.slice(1).forEach((b, i) => {
    const W = wall(line[i], b)
    const n = i === 2 ? 3 : 1
    const step = W.length / n
    const w = Math.min(1.16, step - 0.3)
    k.front('ashlar', W, FOOT, BALCONY - 0.1, Array.from({ length: n }, (_, j): Opening => ({ s: (j + 0.5) * step, w, y0: posts[0], y1: posts[1], nx: 1, ny: 2, recess: 0.3, sill: false, reveal: DRESSED, dark: true })), DRESSED)
    for (let j = 0; j < n; j++) sheet(k, W, (j + 0.5) * step, w, posts[0], posts[1], -0.24)
    // slim posts between the windows, from the sill to the moulding
    for (let j = 0; j <= n; j++) {
      const s = Math.min(W.length - 0.1, Math.max(0.1, j * step))
      k.block('ashlar', W, s - 0.1, s + 0.1, posts[0], posts[1] + 0.12, 0, 0.1, DRESSED, 'tb')
    }
    for (let j = 0; j < n; j++) { // and a box of flowers at the foot of each
      const s = (j + 0.5) * step
      k.block('boards', W, s - w / 2, s + w / 2, posts[0] - 0.36, posts[0] - 0.06, 0, 0.3, '#3b4237')
      flowers(Array.from({ length: whole ? 7 : 4 }, (_, m) => {
        const at = W.spot(s + ((m + 0.5) / (whole ? 7 : 4) - 0.5) * w, 0.17)
        return { at, y: posts[0] - 0.12, size: whole ? 0.34 : 0.46, colour: ['#c9302f', '#f2efe4', '#c43a5d', '#d8463a'][(m + i + j) % 4] }
      }), 'flower', true)
    }
  })
  k.sweep('ashlar', line, [[0, posts[0] - 0.06], [0.16, posts[0] - 0.04], [0.16, posts[0]], [0, posts[0] + 0.02]], DRESSED, false)
  k.sweep('ashlar', line, [[0, posts[1] + 0.08], [0.14, posts[1] + 0.12], [0.14, BALCONY - 0.4], [0.3, BALCONY - 0.3], [0.34, BALCONY - 0.06], [0, BALCONY]], DRESSED, false)
  k.cap('slabs', bowed(0.1), BALCONY, '#9c8f7a')
  // its stone front, solid and low, with a rounded top
  k.sweep('ashlar', bowed(0.06), [[0, BALCONY - 0.05], [0, BALCONY + 0.74], [0.1, BALCONY + 0.78], [0.1, BALCONY + 0.92], [-0.24, BALCONY + 0.92], [-0.24, BALCONY + 0.78], [-0.16, BALCONY + 0.74], [-0.16, BALCONY]], DRESSED, false)
  for (const [i, [u, v]] of bowed(0.0).entries()) if (i && i < 5) k.lathe('ashlar', u, v, [[0.24, BALCONY], [0.24, BALCONY + 0.98], [0.28, BALCONY + 1], [0.28, BALCONY + 1.08], [0, BALCONY + 1.14]], DRESSED, 6)

  // the dark room behind, with its three windows
  const W = wall([WEST, LINK], [WEST, BOW])
  const high: Lights[] = [1.5, 4.35, 7.2].map((s) => ({ s, y0: BALCONY + 0.35, y1: BALCONY + 2.95, widths: [1.25], ny: 2, floor: 1, colour: '#94836a' }))
  k.front('stone', W, FOOT, PARAPET, high.flatMap(holes), '#75695a')
  for (const each of high) {
    frame(k, W, each)
    sheet(k, W, each.s, each.widths[0], each.y0, each.y1, -0.16)
  }

  const out = 2.1
  const [half, beam] = [4.35, PARAPET - 0.62]
  const plane = wall([WEST - out, MIDDLE + half], [WEST - out, MIDDLE - half])
  const spots = [3.7, 2.25, 0.75, -0.75, -2.25, -3.7]
  for (const [i, aside] of spots.entries()) {
    if (!fine && (i === 2 || i === 3)) continue // four posts are enough on the smallest screens
    const [u, v] = [WEST - out + 0.14, MIDDLE + aside]
    k.lathe('iron', u, v, [[0.13, BALCONY], [0.13, BALCONY + 0.3], [0.07, BALCONY + 0.4], [0.055, beam - 0.5], [0.12, beam - 0.42], [0.08, beam - 0.3], [0.15, beam]], IRON, fine ? 8 : 5)
    if (fine) for (const side of [-1, 1]) scroll(k, plane, half - aside, beam, side)
  }
  // the beam they carry, its underside, and the gable over it
  const cover: Spot[] = [[WEST, MIDDLE + half], [WEST - out, MIDDLE + half], [WEST - out, MIDDLE - half], [WEST, MIDDLE - half]]
  k.sweep('ashlar', cover, [[0, beam], [0.02, beam + 0.3], [0.08, beam + 0.32], [0.1, PARAPET - 0.14], [0.34, PARAPET - 0.04], [0.38, PARAPET + 0.1], [-0.1, PARAPET + 0.12]], DRESSED, false)
  soffit(k, 'painted', cover, beam + 0.01, '#a39a89')
  const face = PARAPET + 0.1
  gable(k, plane, -0.34, half * 2 + 0.34, face, GABLE, { thick: 0.34, deep: 0.36, back: 0.5 })
  halfMoon(k, plane, half, face + 0.34, 1.24, fine)
  const [pu] = plane.spot(0)
  k.lathe('ashlar', pu - 0.05, MIDDLE, [[0.26, GABLE + 0.16], [0.26, GABLE + 0.5], [0.14, GABLE + 0.58], [0.3, GABLE + 0.86], [0.22, GABLE + 1.16], [0, GABLE + 1.4]], DRESSED, 8)
  pitched(k, 'u', [WEST - out, MIDDLE - half - 0.35, EAST, MIDDLE + half + 0.35], face, GABLE + 0.06)
}

/** An iron scroll between a column and the beam it holds. */
function scroll(k: Kit, W: Wall, s: number, top: number, side: number) {
  const N = 6
  const at = (t: number, r: number, d: number): Point => W.at(s + side * (0.66 - Math.cos(t * Math.PI / 2) * r), top - 0.62 + Math.sin(t * Math.PI / 2) * r, -0.14 + d)
  for (let i = 0; i < N; i++) {
    const [a, b] = [i / N, (i + 1) / N]
    k.quad('iron', at(a, 0.6, 0), at(a, 0.53, 0), at(b, 0.53, 0), at(b, 0.6, 0), IRON)
  }
}

/** A half-round window with a ring of wedge stones about it. */
function halfMoon(k: Kit, W: Wall, s: number, y: number, r: number, fine: boolean) {
  const N = fine ? 11 : 7
  const at = (t: number, by: number, d: number): Point => W.at(s + Math.cos(t) * by, y + Math.sin(t) * by, d)
  for (let i = 0; i < N; i++) {
    const [a, b] = [i / N * Math.PI, (i + 1) / N * Math.PI]
    k.tri('moon', W.at(s, y, 0.03), at(b, r, 0.03), at(a, r, 0.03), '#3a4650')
    const [p, q] = [a + 0.02, b - 0.02]
    const tone = i % 2 ? DRESSED : '#bda683'
    k.quad('ashlar', at(p, r, 0.12), at(p, r + 0.42, 0.12), at(q, r + 0.42, 0.12), at(q, r, 0.12), tone)
    k.quad('ashlar', at(a, r, 0.03), at(a, r, 0.12), at(b, r, 0.12), at(b, r, 0.03), '#8f8068')
    k.quad('ashlar', at(a, r + 0.42, 0.12), at(a, r + 0.42, 0), at(b, r + 0.42, 0), at(b, r + 0.42, 0.12), tone)
    if (i && i % 2 === (N > 8 ? 1 : 0)) k.quad('painted', at(a - 0.03, 0.1, 0.05), at(a - 0.03, r, 0.05), at(a + 0.03, r, 0.05), at(a + 0.03, 0.1, 0.05), PAINT)
  }
  for (let i = 0; i < N; i++) {
    const [a, b] = [i / N * Math.PI, (i + 1) / N * Math.PI]
    k.quad('painted', at(a, r * 0.48, 0.05), at(a, r * 0.54, 0.05), at(b, r * 0.54, 0.05), at(b, r * 0.48, 0.05), PAINT)
  }
  k.block('ashlar', W, s - r - 0.5, s + r + 0.5, y - 0.2, y, 0, 0.18, DRESSED)
}

/** The bay with the clock: gilt figures on dark red, at a quarter to eight. */
function clock(k: Kit, W: Wall, s: number, y: number, fine: boolean) {
  const at = (t: number, by: number, d: number): Point => W.at(s - Math.sin(t) * by, y + Math.cos(t) * by, d)
  const N = fine ? 28 : 16
  const ring = (r0: number, r1: number, d: number, finish: string, colour: string) => {
    for (let i = 0; i < N; i++) {
      const [a, b] = [i / N * Math.PI * 2, (i + 1) / N * Math.PI * 2]
      if (r0) k.quad(finish, at(a, r0, d), at(b, r0, d), at(b, r1, d), at(a, r1, d), colour)
      else k.tri(finish, at(0, 0, d), at(b, r1, d), at(a, r1, d), colour)
    }
  }
  ring(0.78, 1.02, 0.1, 'ashlar', DRESSED)
  for (let i = 0; i < N; i++) k.quad('ashlar', at(i / N * 6.2832, 1.02, 0.1), at((i + 1) / N * 6.2832, 1.02, 0.1), at((i + 1) / N * 6.2832, 1.02, 0), at(i / N * 6.2832, 1.02, 0), DRESSED)
  ring(0, 0.78, 0.06, 'painted', '#4a1f1c')
  ring(0.7, 0.78, 0.12, 'gilt', '#d9a94c')
  const mark = (t: number, r0: number, r1: number, w: number, d: number) => {
    const side = (r: number, by: number): Point => W.at(s - Math.sin(t) * r - Math.cos(t) * by, y + Math.cos(t) * r - Math.sin(t) * by, d)
    k.quad('gilt', side(r0, -w), side(r0, w), side(r1, w), side(r1, -w), '#e3b456')
  }
  for (let i = 0; i < 12; i++) mark(i / 6 * Math.PI, 0.5, 0.67, i % 3 ? 0.028 : 0.048, 0.08)
  mark(232.5 * Math.PI / 180, -0.08, 0.4, 0.035, 0.1)
  mark(270 * Math.PI / 180, -0.1, 0.62, 0.026, 0.11)
}

function south(k: Kit, work: Work, fine: boolean) {
  const inner = -5.2
  // the clock's bay, and the same again at the other end of the south front
  const W = wall([FORWARD, SOUTH], [FORWARD, CLOCK])
  const [wide, mid] = [W.length, W.length / 2]
  const eave = EAVES - 0.1
  front(k, W, eave, [{ s: mid, y0: 1, y1: 3.7, widths: [0.95, 0.95] }], { more: [{ s: mid, w: 0.72, y0: 4.96, y1: 5.5, nx: 1, ny: 1, sill: false, recess: 0.15, floor: 1 }] })
  clock(k, W, mid, 6.68, fine)
  gable(k, W, 0, wide, eave, 10.5, { face: 'stone', colour: STONE })
  const B = wall([inner, SOUTH], [FORWARD, SOUTH])
  const E = wall([EAST, SOUTH], [EAST - 6, SOUTH])
  for (const wallOf of [B, E]) {
    const s = wallOf.length / 2
    front(k, wallOf, eave, [{ s, y0: 1, y1: 3.7, widths: [1, 1] }, { s, y0: 5.7, y1: 7.8, widths: [1, 1], floor: 1 }])
    gable(k, wallOf, 0, wallOf.length, eave, 10.5, { face: 'stone', colour: STONE })
    if (fine) for (const end of [0, 1] as const) corner(k, wallOf, end, 0.56, eave - 0.2)
  }
  if (fine) for (const end of [0, 1] as const) corner(k, W, end, 0.56, eave - 0.2)
  crossed(k, [FORWARD - 0.05, CLOCK - 0.1, inner + 0.1, SOUTH + 0.05], eave, 10.56)
  crossed(k, [EAST - 6.1, CLOCK - 0.1, EAST + 0.05, SOUTH + 0.05], eave, 10.56)
  for (const [a, b] of [[[FORWARD, CLOCK], [BACK, CLOCK]], [[BACK, LINK], [WEST, LINK]], [[EAST - 6, SOUTH], [EAST - 6, SIDE]], [[inner, SIDE], [inner, SOUTH]]] as [Spot, Spot][]) {
    const turn = wall(a, b)
    k.face('stone', turn, 0, turn.length, FOOT, eave + 0.3, 0, STONE)
  }

  // between the bow and the clock
  const L = wall([BACK, CLOCK], [BACK, LINK])
  front(k, L, EAVES + 0.3, [{ s: L.length / 2, y0: 1, y1: 3.6, widths: [1.15] }, { s: L.length / 2, y0: 5.7, y1: 7.9, widths: [0.62, 0.95, 0.62], post: 0.18, floor: 1 }])
  k.sweep('ashlar', [[BACK, CLOCK], [BACK, LINK]], [[0, EAVES], [0.12, EAVES + 0.06], [0.3, EAVES + 0.2], [0.34, EAVES + 0.42], [-0.2, EAVES + 0.45]], DRESSED, false)

  // the way in from the street: a flat porch on four square posts, a gable over it, and a dormer on either side
  const M = wall([EAST - 6, SIDE], [inner, SIDE])
  const centre = M.length / 2
  front(k, M, EAVES, [{ s: centre, y0: 5.7, y1: 7.9, widths: [0.8, 1.2, 0.8], floor: 1 }, { s: centre - 3.4, y0: 1, y1: 3.5, widths: [0.9] }, { s: centre + 3.4, y0: 1, y1: 3.5, widths: [0.9] }], { more: [{ s: centre, w: 1.7, y0: 0.1, y1: 3.1, type: GLAZING.timber, nx: 2, ny: 1, sill: false, dark: true }] })
  for (const s of [centre - 0.42, centre + 0.42]) k.block('gloss', M, s - 0.4, s + 0.4, 0.12, 3.05, -0.16, -0.08, '#1a2a44')
  const middle = M.spot(centre)[0]
  for (const d of [-3.3, -1.5, 1.5, 3.3]) {
    k.box('ashlar', [middle + d - 0.24, FOOT, SIDE + 2.1], [middle + d + 0.24, 3.5, SIDE + 2.58], DRESSED)
    k.box('ashlar', [middle + d - 0.32, 3.2, SIDE + 2.02], [middle + d + 0.32, 3.5, SIDE + 2.66], DRESSED, '')
  }
  k.box('ashlar', [middle - 3.6, 3.5, SIDE], [middle + 3.6, 4.1, SIDE + 2.7], DRESSED, '')
  k.box('ashlar', [middle - 3.8, 4.1, SIDE], [middle + 3.8, 4.34, SIDE + 2.9], DRESSED, '')
  k.box('slabs', [middle - 3.6, FOOT, SIDE], [middle + 3.6, 0.12, SIDE + 2.9], '#a99c86')
  work.lamps.push({ u: middle, y: 3.05, v: SIDE + 1.3, round: false })
  gable(k, M, centre - 2.1, centre + 2.1, EAVES, 10.9, { face: 'stone', colour: STONE })
  pitched(k, 'v', [middle - 2.15, 11, middle + 2.15, SIDE + 0.05], EAVES, 10.95)
  for (const d of [-3.5, 3.5]) dormer(k, [middle + d * 0.92, SIDE - 1], EAVES + 0.7)
  pitched(k, 'u', [BACK - 0.3, LINK - 0.4, EAST + 0.05, SIDE + 0.35], EAVES, 12.9, [4.4, 0])
}

/** A dormer with a curved head that looks south out of a steep roof. */
function dormer(k: Kit, [u, v]: Spot, y: number) {
  const W = wall([u + 0.7, v], [u - 0.7, v])
  k.front('ashlar', W, y - 0.8, y + 1.5, [{ s: 0.7, w: 0.9, y0: y + 0.15, y1: y + 1.4, nx: 2, ny: 2, floor: 2, sill: false, recess: 0.08 }], DRESSED)
  for (const [a, b] of [[[u + 0.7, v - 3], [u + 0.7, v]], [[u - 0.7, v], [u - 0.7, v - 3]]] as [Spot, Spot][]) k.face('lead', wall(a, b), 0, 3, y - 0.8, y + 1.5, 0, LEAD)
  const N = 6
  const at = (i: number, z: number): Point => [u - Math.cos(i / N * Math.PI) * 0.84, y + 1.5 + Math.sin(i / N * Math.PI) * 0.42, z]
  for (let i = 0; i < N; i++) {
    k.quad('lead', at(i, v - 3), at(i, v + 0.14), at(i + 1, v + 0.14), at(i + 1, v - 3), LEAD)
    k.tri('ashlar', [u, y + 1.5, v + 0.12], at(i + 1, v + 0.12), at(i, v + 0.12), DRESSED)
  }
}

/** The plain sides: a taller block at the north-east corner, and sashes in rows. */
function plain(k: Kit) {
  const TALL = 10.9
  const rows = (s: number, w: number[], floors: number[][]) => floors.map(([y0, y1], floor): Lights => ({ s, y0, y1, widths: w, floor, nx: 2 }))
  const three = [[1, 3], [4.5, 6.4], [7.9, 9.6]]
  const N = wall([-1, NORTH - 0.3], [EAST, NORTH - 0.3])
  front(k, N, TALL, [1.9, 5.2, 9.6].flatMap((s) => rows(s, [1.05], three)), { ledge: false })
  const E = wall([EAST, NORTH - 0.3], [EAST, BOW])
  front(k, E, TALL, [2, 5.4, 8.8, 12].flatMap((s) => rows(s, [1.05], three)), { ledge: false })
  const M = wall([EAST, BOW], [EAST, LINK])
  front(k, M, PARAPET, [{ s: 2.4, y0: 1, y1: 3.6, widths: [1.05], nx: 2 }, { s: 6.2, y0: 1, y1: 3.6, widths: [1.05], nx: 2 }, { s: 4.35, y0: 5.7, y1: 8, widths: [1.1, 1.1], floor: 1, nx: 2 }])
  gable(k, M, -0.1, M.length + 0.1, PARAPET, GABLE, { face: 'stone', colour: STONE, deep: 0.12 })
  const S = wall([EAST, LINK], [EAST, SOUTH])
  front(k, S, EAVES, [2.6, 7.4].flatMap((s) => rows(s, [1.05], [[1, 3.6], [5.6, 7.6]])))
  k.tri('stone', [EAST, EAVES, SIDE + 0.35], [EAST, EAVES, LINK - 0.4], [EAST, 12.9, (SIDE + LINK) / 2], STONE)
  k.tri('stone', [EAST, EAVES - 0.1, SOUTH], [EAST, EAVES - 0.1, CLOCK], [EAST, 10.5, (SOUTH + CLOCK) / 2], STONE)
  for (const [a, b] of [[[-1, BOW], [-1, NORTH - 0.3]], [[EAST, BOW], [-1, BOW]]] as [Spot, Spot][]) k.front('stone', wall(a, b), PARAPET - 0.5, TALL, [], STONE)
  const box: Spot[] = [[-1, NORTH - 0.3], [EAST, NORTH - 0.3], [EAST, BOW], [-1, BOW]]
  k.sweep('ashlar', box, [[0, TALL - 0.3], [0.14, TALL - 0.2], [0.34, TALL - 0.04], [0.36, TALL + 0.12], [0.1, TALL + 0.14]], DRESSED)
  pitched(k, 'v', [-1.34, NORTH - 0.64, EAST + 0.34, BOW + 0.34], TALL + 0.1, 14, [5, 5])
}

/** The clubhouse, every side of it, and what stands on its roofs. */
export function house(work: Work) {
  const { k, detail } = work
  const fine = detail.mouldings
  k.group = 'own clubhouse'
  k.trim = { finish: 'ashlar', colour: DRESSED, reveal: '#a8967a' }
  north(k, fine)
  bow(k, work, fine)
  south(k, work, fine)
  plain(k)
  k.face('stone', wall([-1, NORTH], [-1, NORTH - 0.3]), 0, 0.3, FOOT, 10.9, 0, STONE)
  core(k, [-9.6, FOOT, NORTH + 1], [EAST - 1, 8.9, BOW - 0.6])
  core(k, [-8.4, FOOT, BOW - 0.6], [EAST - 1, 8.9, LINK])
  core(k, [-9.4, FOOT, LINK], [EAST - 1, 8, SIDE - 1])
  k.group = 'own chimneys'
  for (const [u, v, top, long] of [[-0.6, NORTH + 1.6, 14.9, 2.2], [EAST - 0.7, -9.4, 15.9, 2.4], [-1, BOW - 1.3, 15, 1.9], [5.4, LINK, 14.9, 2.3], [-5.4, LINK, 14.7, 2.3], [EAST - 0.6, 11.1, 15.4, 2.2], [3, NORTH + 6, 16, 1.9]] as const) stack(k, [u, v], EAVES, top, { long })
  for (const [u, v, foot, top] of [[-8.3, 13.2, 10.4, 15.6], [5, -9.5, 13.8, 18]] as const) {
    k.lathe('iron', u, v, [[0.06, foot], [0.035, top], [0.1, top + 0.08], [0, top + 0.2]], IRON, 5)
    k.quad('iron', [u - 0.7, top - 0.36, v], [u + 0.5, top - 0.36, v], [u + 0.5, top - 0.3, v], [u - 0.7, top - 0.3, v], IRON)
    k.tri('iron', [u + 0.3, top - 0.58, v], [u + 0.85, top - 0.33, v], [u + 0.3, top - 0.08, v], IRON)
  }
}
