import type { Point } from '../../kit/building/Faces'
import { Kit } from '../../kit/building/Kit'
import { wall } from '../../kit/building/Walls'
import { chance } from '../../kit/random'
import type { Work } from '../kind'
import { FLOOR, HUTS, JETTY } from './measures'

// One hut in its own axes: u to the right as the terrace looks, v out over the lagoon, y up from the water. The room stands on the landward side of its deck.

const DECK = 2.4
const [EAVES, CEILING] = [4.9, 5.2]
const [THATCH, AGED, FRAME, PANEL, PLANK, PILE, WEED, LINEN] = ['#a98c66', '#7d6a58', '#5b4030', '#9c7250', '#ab967f', '#a8988f', '#5f6550', '#e6dfd1']
const [WEST, EAST, NORTH, SOUTH] = [-4.2, 3.6, -4, 1]

interface Roof { u: number; v: number; wide: number; deep: number; eaves: number; rise: number; /** Length of its ridge as a share of its width. */ ridge: number }
/** Palm leaf laid in thick courses over a hipped roof that bulges a little, with a ragged edge. */
function thatched(k: Kit, { u, v, wide, deep, eaves, rise, ridge }: Roof, whole: boolean, turns: number, seed: number) {
  const courses = 7
  const random = chance(seed)
  const shape = (n: number, t: number) => Math.sign(n) * Math.abs(n) ** (0.42 + 0.4 * t)
  const at = (round: number, t: number, out = 0, down = 0): Point => {
    const a = round * Math.PI * 2
    const shrink = (1 - t) ** 0.9
    return [u + (wide * (ridge + (1 - ridge) * shrink) + out) * shape(Math.cos(a), t), eaves + rise * t - down, v - (deep * (0.03 + 0.97 * shrink) + out) * shape(Math.sin(a), t)]
  }
  /** No course ends in a straight line. */
  const hang = (course: number, i: number) => 0.13 * Math.abs(Math.sin((i % turns) * 12.9 + course * 7.3 + seed))
  const tones = [THATCH, '#9b8062', '#8f775d', '#a5895f', AGED]
  for (let c = 0; c < courses; c++) for (let i = 0; i < turns; i++) {
    const [a, b, low, high] = [i / turns, (i + 1) / turns, c / courses, (c + 1) / courses]
    const colour = tones[Math.floor(random() * tones.length)]
    const length = (wide + deep) * 2 * (1 - low * 0.7)
    const metres = (s: number, y: number) => [s * length + c * 3.7, y] as const
    const slope = Math.hypot(rise, deep) / courses
    // the lip of a course hangs over the one below it, and its front is cut straight
    const [p, q] = [hang(c, i), hang(c, i + 1)]
    k.quad('thatch', at(a, low, 0.13, p), at(b, low, 0.13, q), at(b, high, 0.02), at(a, high, 0.02), colour, [metres(a, c * slope), metres(b, c * slope), metres(b, (c + 1) * slope), metres(a, (c + 1) * slope)])
    k.quad('thatch', at(a, low, 0.03, p + 0.09), at(b, low, 0.03, q + 0.09), at(b, low, 0.13, q), at(a, low, 0.13, p), c ? '#6d5c4a' : '#85705a', [metres(a, 0), metres(b, 0), metres(b, 0.17), metres(a, 0.17)])
  }
  // what hangs over the eaves: two curtains of leaf ends, whose finish gives every strand a length of its own
  const around = (wide + deep) * 3.4
  for (const [out, long, colour] of [[0.15, 0.62, '#9a8062'], [0.03, 0.74, '#6a5848']] as const) for (let i = 0; i < turns; i++) {
    const [p, q] = [i / turns, (i + 1) / turns]
    k.quad('straw', at(p, 0, out - 0.05, long), at(q, 0, out - 0.05, long), at(q, 0, out, -0.02), at(p, 0, out, -0.02), colour, [[p * around + out * 50, 1], [q * around + out * 50, 1], [q * around + out * 50, 0], [p * around + out * 50, 0]])
  }
  // the underside, lit from the room
  for (let i = 0; i < turns; i++) k.quad('indoors', at((i + 1) / turns, 0, -0.02, 0.1), at(i / turns, 0, -0.02, 0.1), at(i / turns, 0.3, -0.5, 0.25), at((i + 1) / turns, 0.3, -0.5, 0.25), '#3a2a1e')
  for (let i = 0; i < (whole ? turns : 0); i += 2) { // and its rafters
    const [a, b] = [i / turns, (i + 0.22) / turns]
    k.quad('indoors', at(b, 0, -0.04, 0.16), at(a, 0, -0.04, 0.16), at(a, 0.3, -0.55, 0.33), at(b, 0.3, -0.55, 0.33), '#7d5a40')
  }
  const half = wide * ridge
  const top = eaves + rise
  for (let n = -half - 0.35; n < half + 0.3; n += 0.34) { // a cap plaited over the ridge, knot by knot
    const m = Math.min(half + 0.4, n + 0.4)
    for (const side of [-1, 1]) {
      const e = [[n, top - 0.42, v + side * 0.52], [m, top - 0.42, v + side * 0.52], [m, top + 0.16, v], [n, top + 0.16, v]].map(([x, y, z]): Point => [u + x, y, z])
      k.quad('thatch', ...(side > 0 ? [e[0], e[1], e[2], e[3]] : [e[1], e[0], e[3], e[2]]) as [Point, Point, Point, Point], Math.round(n * 3) % 2 ? '#8b7459' : '#6e5c4a')
    }
  }
  for (const side of [-1, 1]) {
    const x = u + side * (half + 0.4)
    const [a, b]: Point[] = [[x, top - 0.42, v + side * 0.52], [x, top - 0.42, v - side * 0.52]]
    k.tri('thatch', a, b, [x, top + 0.16, v], '#6e5c4a')
  }
}

/** A wall of plaited panels in dark frames, with a shuttered window that glows where somebody is at home. */
function panelled(k: Kit, a: readonly [number, number], b: readonly [number, number], lights: readonly (readonly [from: number, to: number, low: number, high: number, dim?: boolean])[], posts: readonly number[]) {
  const W = wall(a, b)
  k.front('plaited', W, DECK, CEILING, [], PANEL)
  for (const [from, to, low, high, dim] of lights) {
    k.face('indoors', W, from, to, low, high, 0.03, dim ? '#7d5336' : '#c79a68')
    const frame = (s0: number, s1: number, y0: number, y1: number, out = 0.09) => k.block('painted', W, s0, s1, y0, y1, 0, out, FRAME)
    frame(from - 0.08, from, low - 0.08, high + 0.08)
    frame(to, to + 0.08, low - 0.08, high + 0.08)
    frame(from, to, high, high + 0.08)
    frame(from - 0.06, to + 0.06, low - 0.1, low, 0.13)
    const bars = Math.max(1, Math.round((to - from) / 0.5))
    for (let i = 1; i < bars; i++) frame(from + (to - from) * i / bars - 0.02, from + (to - from) * i / bars + 0.02, low, high, 0.06)
    for (let y = low + 0.5; y < high - 0.2; y += 0.5) frame(from, to, y - 0.015, y + 0.015, 0.05)
  }
  for (const s of posts) k.block('painted', W, s - 0.07, s + 0.07, DECK, CEILING, 0, 0.08, FRAME)
  k.block('painted', W, 0, W.length, DECK, DECK + 0.14, 0, 0.07, FRAME)
  k.block('painted', W, 0, W.length, CEILING - 0.45, CEILING - 0.33, 0, 0.07, FRAME)
}

function rail(k: Kit, [a, b]: readonly [number, number], [c, d]: readonly [number, number], posts: number) {
  for (let i = 0; i <= posts; i++) {
    const [u, v] = [a + (c - a) * i / posts, b + (d - b) * i / posts]
    k.box('painted', [u - 0.05, DECK, v - 0.05], [u + 0.05, DECK + 1.04, v + 0.05], FRAME)
  }
  const [u0, u1, v0, v1] = [Math.min(a, c), Math.max(a, c), Math.min(b, d), Math.max(b, d)]
  k.box('boards', [u0 - 0.06, DECK + 1, v0 - 0.06], [u1 + 0.06, DECK + 1.06, v1 + 0.06], '#7a5c45', '')
  for (const y of k.fine ? [0.25, 0.5, 0.75] : [0.5]) k.box('boards', [u0 - 0.02, DECK + y, v0 - 0.02], [u1 + 0.02, DECK + y + 0.035, v1 + 0.02], FRAME, '')
}

/** Something stuffed: a box whose upper edges are round, a seam about its middle. */
function cushion(k: Kit, [u0, y0, v0]: Point, [u1, y1, v1]: Point, colour: string, side = colour) {
  const r = Math.min(0.07, (y1 - y0) * 0.6)
  const ring = (y: number, d: number): Point[] => [[u0 + d, y, v1 - d], [u1 - d, y, v1 - d], [u1 - d, y, v0 + d], [u0 + d, y, v0 + d]]
  const rings = [ring(y0, r * 0.3), ring((y0 + y1 - r) / 2, -0.012), ring(y1 - r, 0), ring(y1 - r * 0.3, r * 0.3), ring(y1, r)]
  for (let i = 0; i < 4; i++) for (let n = 0; n < 4; n++) k.quad('canvas', rings[i][n], rings[i][(n + 1) % 4], rings[i + 1][(n + 1) % 4], rings[i + 1][n], i < 2 ? side : colour)
  k.quad('canvas', rings[4][0], rings[4][1], rings[4][2], rings[4][3], colour)
}

/** A bed for the sun: a low frame, a cushion and its raised head, and a towel. */
function lounger(k: Kit, u: number) {
  const [w, y] = [0.72, DECK]
  for (const [a, b] of [[u, 1.6], [u + w - 0.07, 1.6], [u, 3.5], [u + w - 0.07, 3.5]]) k.box('painted', [a, y, b], [a + 0.07, y + 0.24, b + 0.07], FRAME)
  k.box('painted', [u - 0.02, y + 0.2, 1.5], [u + w + 0.02, y + 0.27, 3.62], '#7a5c45', '')
  cushion(k, [u + 0.02, y + 0.27, 2.25], [u + w - 0.02, y + 0.4, 3.6], LINEN)
  const head: Point[] = [[u + 0.02, y + 0.4, 2.3], [u + w - 0.02, y + 0.4, 2.3], [u + w - 0.02, y + 0.92, 1.56], [u + 0.02, y + 0.92, 1.56]]
  k.quad('canvas', head[0], head[1], head[2], head[3], LINEN)
  const back = head.map(([a, b, c]): Point => [a, b - 0.1, c - 0.08])
  k.quad('canvas', back[1], back[0], back[3], back[2], '#b9b0a0')
  k.quad('canvas', head[3], head[2], back[2], back[3], LINEN)
  for (const [i, j] of [[1, 2], [3, 0]]) k.quad('canvas', head[i], back[i], back[j], head[j], '#cfc7b7')
  cushion(k, [u - 0.01, y + 0.385, 2.98], [u + w + 0.01, y + 0.43, 3.46], '#c98a68')
  for (const v of [3.03, 3.35]) k.box('canvas', [u, y + 0.43, v], [u + w, y + 0.433, v + 0.05], '#8f4a36')
}

function build(k: Kit, whole: boolean, seed: number) {
  // the deck on its nine piles, with the beams that carry it
  const boards = (u0: number, v0: number, u1: number, v1: number, y: number, colour = PLANK, thick = 0.14) => {
    k.quad('boards', [u0, y, v1], [u1, y, v1], [u1, y, v0], [u0, y, v0], colour, [[u0, v1], [u1, v1], [u1, v0], [u0, v0]])
    k.box('boards', [u0, y - thick, v0], [u1, y, v1], '#8d7a67', 'tb')
    k.quad('boards', [u0, y - thick, v0], [u1, y - thick, v0], [u1, y - thick, v1], [u0, y - thick, v1], '#5a4c40')
  }
  boards(-4.6, -4.4, 4, 4.6, DECK)
  const pile = (u: number, v: number, top: number, r = 0.25) => {
    const sides = whole ? 8 : 5
    k.lathe('stucco', u, v, [[r * 1.04, FLOOR - 0.3], [r * 1.02, 0.5]], WEED, sides)
    k.lathe('stucco', u, v, [[r * 1.02, 0.5], [r, 0.75], [r, top]], PILE, sides)
  }
  for (const u of [-4, -0.3, 3.4]) {
    for (const v of [-3.8, 0.2, 4]) pile(u, v, DECK - 0.4)
    k.box('boards', [u - 0.14, DECK - 0.42, -4.3], [u + 0.14, DECK - 0.14, 4.5], '#6f5f50', '')
  }
  // the room: its back to the jetty, a door in it, and two high windows
  panelled(k, [WEST, NORTH], [EAST, NORTH], [[0.8, 2.6, 3.7, 4.6, seed > 43], [5.5, 7.1, 3.7, 4.6, seed < 43], [3.55, 4.55, 2.62, 4.6]], [0.07, 3.1, 5, 7.73])
  panelled(k, [EAST, NORTH], [EAST, SOUTH], [[1.3, 3.7, 3.1, 4.6]], [0.07, 2.5, 4.93])
  panelled(k, [WEST, SOUTH], [WEST, NORTH], [[1.3, 3.7, 3.1, 4.6]], [0.07, 2.5, 4.93])
  // towards the lagoon it stands open between two panels, with its doors slid back
  panelled(k, [-2.4, SOUTH], [WEST, SOUTH], [], [0.07, 1.73])
  panelled(k, [EAST, SOUTH], [2.2, SOUTH], [], [0.07, 1.33])
  k.box('painted', [-2.5, CEILING - 0.3, SOUTH - 0.08], [2.3, CEILING, SOUTH + 0.08], FRAME, '')
  for (const [u0, u1] of [[-2.4, -1.5], [1.3, 2.2]]) {
    k.box('painted', [u0, DECK, SOUTH - 0.04], [u0 + 0.06, CEILING - 0.3, SOUTH + 0.04], FRAME)
    k.box('painted', [u1 - 0.06, DECK, SOUTH - 0.04], [u1, CEILING - 0.3, SOUTH + 0.04], FRAME)
    k.box('painted', [u0, CEILING - 0.38, SOUTH - 0.04], [u1, CEILING - 0.3, SOUTH + 0.04], FRAME, '')
    for (let y = DECK + 0.6; y < 4.8; y += 0.6) k.box('painted', [u0, y, SOUTH - 0.02], [u1, y + 0.03, SOUTH + 0.02], FRAME, '')
  }
  const inner = (a: Point, b: Point, c: Point, d: Point, colour: string) => k.quad('indoors', a, b, c, d, colour)
  const [w, e, n, s] = [WEST + 0.06, EAST - 0.06, NORTH + 0.06, SOUTH - 0.06]
  inner([w, DECK, n], [e, DECK, n], [e, CEILING, n], [w, CEILING, n], '#a87f58')
  inner([w, DECK, s], [w, DECK, n], [w, CEILING, n], [w, CEILING, s], '#8a6546')
  inner([e, DECK, n], [e, DECK, s], [e, CEILING, s], [e, CEILING, n], '#8a6546')
  inner([w, DECK + 0.02, s], [e, DECK + 0.02, s], [e, DECK + 0.02, n], [w, DECK + 0.02, n], '#7a5a40')
  inner([-1.45, DECK + 0.04, -0.2], [0.95, DECK + 0.04, -0.2], [0.95, DECK + 0.04, 0.8], [-1.45, DECK + 0.04, 0.8], '#3f9a93') // the pane in the floor, with the lagoon under it
  k.box('indoors', [-1.4, DECK, -3.7], [0.9, DECK + 0.34, -1.5], '#6b4b36')
  k.box('indoors', [-1.34, DECK + 0.34, -3.6], [0.84, DECK + 0.62, -1.55], '#c9c2b4')
  for (const u of [-1.2, -0.15]) k.box('indoors', [u, DECK + 0.62, -3.55], [u + 0.9, DECK + 0.8, -3.05], '#d6cfc2')
  k.box('indoors', [-1.36, DECK + 0.6, -2.3], [0.86, DECK + 0.65, -1.6], '#a65f44')
  k.box('indoors', [-1.7, DECK, -3.94], [1.2, DECK + 1.3, -3.7], '#6b4b36')
  k.lathe('lampGlass', -0.25, -1, [[0.04, 4.6], [0.2, 4.45], [0.24, 4.2], [0.14, 4.02], [0, 4]].reverse() as [number, number][], '#ffffff', 8)
  thatched(k, { u: -0.3, v: -1.5, wide: 5, deep: 3.85, eaves: EAVES, rise: 3.6, ridge: 0.3 }, whole, whole ? 32 : 18, seed)
  thatched(k, { u: -2.6, v: 2.7, wide: 2.3, deep: 2.1, eaves: EAVES - 0.1, rise: 1.9, ridge: 0.14 }, whole, whole ? 20 : 12, seed + 1)
  for (const [u, v] of [[-4.3, 4.3], [-0.9, 4.3]]) k.lathe('painted', u, v, [[0.1, DECK], [0.09, EAVES + 0.2]], FRAME, 6)
  // the terrace
  for (const u of [1, 2.35]) lounger(k, u)
  k.lathe('lampGlass', 3.6, 4.2, [[0.1, DECK + 0.05], [0.13, DECK + 0.35], [0, DECK + 0.4]], '#ffffff', 6)
  rail(k, [-4.5, 4.5], [-0.9, 4.5], 4)
  rail(k, [-4.5, 1.2], [-4.5, 4.5], 4)
  rail(k, [3.9, 1.2], [3.9, 4.5], 4)
  cushion(k, [-4.0, DECK, 2.2], [-3.1, DECK + 0.4, 4.1], '#7a5c45', '#6b5040')
  cushion(k, [-4.0, DECK + 0.4, 2.2], [-3.1, DECK + 0.56, 4.1], LINEN)
  cushion(k, [-4.05, DECK + 0.5, 2.25], [-3.8, DECK + 0.95, 4.05], '#b8745a')
  const round = (u: number, v: number, floor: number, foot: number, r: number, high: number, colour: string) => {
    k.lathe('boards', u, v, [[foot, floor], [foot * 0.55, floor + high - 0.08], [r, floor + high - 0.05], [r, floor + high], [0, floor + high]], colour, whole ? 14 : 7)
  }
  // and a low one between the beds, with a green nut to drink from
  round(2.04, 2.5, DECK, 0.1, 0.25, 0.34, '#7a5c45')
  k.lathe('gloss', 2.08, 2.45, [[0.05, DECK + 0.34], [0.085, DECK + 0.41], [0.06, DECK + 0.48], [0, DECK + 0.48]], '#6f8f3a', 8)
  k.box('painted', [2.09, DECK + 0.46, 2.45], [2.1, DECK + 0.6, 2.46], '#d8cdb9')
  // and down to the water, by broad steps with a rope on either side, to a landing with a ladder
  const [FOOT, LAND] = [4.6, 7.9]
  const many = 9
  for (let i = 0; i < many; i++) boards(-0.45, FOOT + i * 0.36, 1.15, FOOT + 0.38 + i * 0.36, DECK - 0.18 * (i + 1), ['#a08b75', '#ab967f', '#98836d'][i % 3], 0.06)
  for (const u of [-0.47, 1.11]) {
    k.quad('boards', [u, DECK - 0.06, FOOT - 0.05], [u, DECK - 0.34, FOOT - 0.05], [u, 0.4, LAND], [u, 0.68, LAND], FRAME)
    k.quad('boards', [u + 0.05, DECK - 0.34, FOOT - 0.05], [u + 0.05, DECK - 0.06, FOOT - 0.05], [u + 0.05, 0.68, LAND], [u + 0.05, 0.4, LAND], FRAME)
    const posts = [0, 1, 2].map((i) => [DECK - i * 0.86, FOOT + 0.05 + i * 1.62] as const)
    for (const [y, v] of posts) k.lathe('painted', u + 0.02, v, [[0.05, y - 0.3], [0.045, y + 0.92], [0, y + 0.95]], FRAME, 5)
    for (const i of [0, 1]) for (const n of whole ? [0, 1, 2, 3] : [0, 1]) { // the rope sags between them
      const [[y0, v0], [y1, v1]] = [posts[i], posts[i + 1]]
      const step = whole ? 4 : 2
      const spot = (t: number): Point => [u + 0.02, y0 + (y1 - y0) * t + 0.84 - 0.34 * t * (1 - t), v0 + (v1 - v0) * t]
      const [p, q] = [spot(n / step), spot((n + 1) / step)]
      for (const [a, b] of [[0.016, 0], [0, 0.016], [-0.016, 0], [0, -0.016]].map((each, j, all) => [each, all[(j + 1) % 4]])) k.quad('painted', [p[0] + b[0], p[1] + b[1], p[2]], [p[0] + a[0], p[1] + a[1], p[2]], [q[0] + a[0], q[1] + a[1], q[2]], [q[0] + b[0], q[1] + b[1], q[2]], '#cbbd9f')
    }
  }
  boards(-2.3, LAND - 0.05, 2.9, LAND + 2.5, 0.6, '#b3a08a')
  // there a table is laid for two, by the water
  const [tu, tv, top] = [-1.35, LAND + 1.45, 1.3]
  round(tu, tv, 0.6, 0.24, 0.5, 0.7, '#8a684c')
  k.lathe('canvas', tu, tv, [[0.34, top + 0.004], [0, top + 0.006]], '#e0d4bd', whole ? 14 : 7)
  for (const [u, v] of [[tu + 0.1, tv - 0.85], [tu - 0.1, tv + 0.78]]) round(u, v, 0.6, 0.18, 0.24, 0.42, '#6b4b36'), k.lathe('canvas', u, v, [[0.24, 1.02], [0.25, 1.06], [0.19, 1.1], [0, 1.1]], '#3f8f92', whole ? 10 : 6)
  k.lathe('gloss', tu, tv, [[0.07, top], [0.16, top + 0.09], [0, top + 0.03]], '#5b4030', whole ? 10 : 6)
  for (const [u, v, r, colour] of [[-0.05, 0.03, 0.062, '#d98a35'], [0.06, 0.01, 0.058, '#c9a63a'], [0, -0.06, 0.06, '#a8432f']] as const) k.lathe('gloss', tu + u, tv + v, [[0, top + 0.02], [r, top + 0.02 + r], [0, top + 0.02 + r * 2]], colour, 6)
  for (const v of [-0.3, 0.3]) k.lathe('gloss', tu + 0.12, tv + v, [[0.03, top], [0.045, top + 0.15], [0, top + 0.13]], '#c9dcd6', 6)
  k.lathe('lampGlass', tu - 0.26, tv + 0.12, [[0.04, top], [0.05, top + 0.12], [0, top + 0.14]], '#ffffff', 6)
  for (const u of [-2.15, 2.75]) for (const v of [LAND + 0.15, LAND + 2.3]) pile(u, v, 1, 0.1), k.lathe('stucco', u, v, [[0.1, 1], [0, 1.03]], PILE, whole ? 8 : 5)
  for (const u of [0.1, 0.6]) k.box('boards', [u - 0.03, -0.5, LAND + 2.5], [u + 0.03, 1.4, LAND + 2.56], FRAME)
  for (const y of [-0.1, 0.25]) k.box('boards', [0.1, y, LAND + 2.5], [0.6, y + 0.05, LAND + 2.56], FRAME, '')
}

/** The four of them, two ways of building by turns so that no roof is quite as the next. */
export function huts({ to, whole, k: { fine } }: Work, sea: number) {
  for (const odd of [0, 1]) {
    const k = new Kit(chance(70 + odd))
    k.fine = fine
    k.group = `own hut ${odd}`
    build(k, whole, 40 + odd * 7)
    const stands = HUTS.filter((_, i) => i % 2 === odd).map(({ u, v, turn }) => ({ at: [u, sea, v] as const, turn }))
    for (const { group, finish, shape } of k.raise()) to.crowd(to.shape(`${group} ${finish}`, () => shape), stands, { name: `${group} ${finish}`, frame: 'building', finish, casts: finish !== 'indoors', receives: true })
  }
}
export const BRANCH_WIDE = JETTY.wide * 0.62
