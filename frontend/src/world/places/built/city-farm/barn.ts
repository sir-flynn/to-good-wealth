import type { Point, Spot } from '../../kit/building/Faces'
import { type Opening, wall } from '../../kit/building/Walls'
import type { Kit } from '../../kit/building/Kit'
import type { Work } from '../kind'
import { rect } from '../curves'
import { Clay, stand } from './Clay'
import { beam } from './make'
import { BARN, BRICK, GALVANISED, RED, SHEET, SLEEPER, STRAW, TRIM } from './measures'

const { west, east, north, south, middle, foot, eaves, ridge, opening, head } = BARN
const [INNER, IRON, DARK] = ['#96704f', '#2c2a2a', '#55402f']

/** A bale of straw with its two strings. Turned anticlockwise from above. */
export function bale(k: Kit, [u, y, v]: Point, turn = 0, fine = true, long = 1) {
  const [c, s] = [Math.cos(turn) * long / 2, -Math.sin(turn) * long / 2]
  beam(k, 'straw', [u - c, y + 0.19, v - s], [u + c, y + 0.19, v + s], 0.48, 0.38, STRAW)
  if (fine) for (const at of [-0.45, 0.45]) beam(k, 'plain', [u + c * at * 0.97, y + 0.19, v + s * at * 0.97], [u + c * at * 1.03, y + 0.19, v + s * at * 1.03], 0.495, 0.395, '#8a5a3a', '')
}

/** One half of the great door: boards in a white frame with a cross, hung at one side of the opening and thrown open. Seen from both sides. */
function door({ k }: Work, hinge: Spot, way: Spot) {
  const [wide, high, y] = [opening / 2 - 0.03, head - 0.1, foot * 0.2 + 0.06]
  const out: Spot = [-way[1], way[0]]
  const at = (s: number, up: number, o = 0): Point => [hinge[0] + way[0] * s + out[0] * o, y + up, hinge[1] + way[1] * s + out[1] * o]
  for (const side of [1, -1]) {
    const face = (a: Point, b: Point, c: Point, d: Point) => (side > 0 ? k.quad('planks', a, b, c, d, RED[0], [[0, 0.8], [wide, 0.8], [wide, high], [0, high]]) : k.quad('planks', b, a, d, c, RED[0], [[wide, 0.8], [0, 0.8], [0, high], [wide, high]]))
    face(at(0, 0, side * 0.03), at(wide, 0, side * 0.03), at(wide, high, side * 0.03), at(0, high, side * 0.03))
    const o = side * 0.055
    const bar = (a: [number, number], b: [number, number], w = 0.17) => beam(k, 'painted', at(...a, o), at(...b, o), Math.abs(a[0] - b[0]) < 0.01 ? w : 0.05, Math.abs(a[0] - b[0]) < 0.01 ? 0.05 : w, TRIM, '')
    // upright bars lie flat to the door, so their width runs along it
    for (const s of [0.085, wide - 0.085]) upright(k, at, s, o, high)
    for (const up of [0.09, high / 2, high - 0.09]) bar([0, up], [wide, up])
    for (const [from, to] of [[0.18, high / 2 - 0.09], [high / 2 + 0.09, high - 0.18]]) {
      cross(k, at, [0.17, from], [wide - 0.17, to], o)
      cross(k, at, [wide - 0.17, from], [0.17, to], o * 1.02)
    }
  }
  for (const up of [0.5, high - 0.5]) beam(k, 'iron', at(-0.04, up, 0.09), at(0.6, up, 0.09), 0.02, 0.07, IRON)
}
type At = (s: number, up: number, o?: number) => Point
function upright(k: Kit, at: At, s: number, o: number, high: number) {
  const t = Math.sign(o) * 0.025
  const q = (a: Point, b: Point, c: Point, d: Point) => (o > 0 ? k.quad('painted', a, b, c, d, TRIM) : k.quad('painted', b, a, d, c, TRIM))
  q(at(s - 0.085, 0, o + t), at(s + 0.085, 0, o + t), at(s + 0.085, high, o + t), at(s - 0.085, high, o + t))
  q(at(s + 0.085, 0, o + t), at(s + 0.085, 0, 0), at(s + 0.085, high, 0), at(s + 0.085, high, o + t))
  q(at(s - 0.085, 0, 0), at(s - 0.085, 0, o + t), at(s - 0.085, high, o + t), at(s - 0.085, high, 0))
}
/** A brace from one corner to another, lying on the boards. */
function cross(k: Kit, at: At, [s0, y0]: Spot, [s1, y1]: Spot, o: number) {
  const long = Math.hypot(s1 - s0, y1 - y0)
  const [p, q] = [-(y1 - y0) / long * 0.075, (s1 - s0) / long * 0.075]
  const t = o + Math.sign(o) * 0.018
  const corners = [at(s0 - p, y0 - q, t), at(s1 - p, y1 - q, t), at(s1 + p, y1 + q, t), at(s0 + p, y0 + q, t)] as const
  if (o > 0) k.quad('painted', ...corners, TRIM)
  else k.quad('painted', corners[1], corners[0], corners[3], corners[2], TRIM)
}

/** Red boards, white trim and doors thrown wide, with the lamp lit on straw inside. */
export function barn(work: Work) {
  const { k, at, lamps, detail, whole } = work
  k.group = 'own barn'
  k.trim = { finish: 'painted', colour: TRIM, reveal: TRIM }
  const ground = at(6, middle)
  const y = (up: number) => ground + up
  const W = wall([west, south], [west, north])
  const half = (south - north) / 2
  const [a, b] = [half - opening / 2, half + opening / 2]
  const gable = (up: number) => half * (ridge - up) / (ridge - eaves)
  // the front: three panels about the opening, and the gable about the loft door
  const LOFT = { wide: 1.4, low: 4.72, high: 6.32 }
  k.face('brick', W, 0, a, y(-0.5), y(foot), 0.03, BRICK)
  k.face('brick', W, b, W.length, y(-0.5), y(foot), 0.03, BRICK)
  k.face('planks', W, 0, a, y(foot), y(eaves), 0, RED[0])
  k.face('planks', W, b, W.length, y(foot), y(eaves), 0, RED[0])
  k.face('planks', W, a, b, y(head), y(eaves), 0, RED[1])
  const slab = (s0: number, s1: number, y0: number, y1: number, l0: number, l1: number, colour: string) => // a face whose sides may slope
    k.quad('planks', W.at(s1, y(y0)), W.at(s0, y(y0)), W.at(l0, y(y1)), W.at(l1, y(y1)), colour, [[-s1, y0], [-s0, y0], [-l0, y1], [-l1, y1]])
  const [l0, l1] = [half - LOFT.wide / 2, half + LOFT.wide / 2]
  slab(0, l0, eaves, LOFT.low, half - gable(LOFT.low), l0, RED[1])
  slab(l1, W.length, eaves, LOFT.low, l1, half + gable(LOFT.low), RED[1])
  slab(l0, l1, eaves, LOFT.low, l0, l1, RED[1])
  slab(half - gable(LOFT.low), l0, LOFT.low, LOFT.high, half - gable(LOFT.high), l0, RED[1])
  slab(l1, half + gable(LOFT.low), LOFT.low, LOFT.high, l1, half + gable(LOFT.high), RED[1])
  slab(half - gable(LOFT.high), half + gable(LOFT.high), LOFT.high, ridge, half - 0.001, half + 0.001, RED[1])
  // the loft: a deep lit opening with bales in it, its frame, and the hoist over it
  const inner = (s0: number, s1: number, y0: number, y1: number, out: number, finish: string, colour: string) => k.face(finish, W, s0, s1, y(y0), y(y1), out, colour)
  inner(l0, l1, LOFT.low, LOFT.high, -1.1, 'lit', '#d99a52')
  k.quad('straw', W.at(l1, y(LOFT.low)), W.at(l1, y(LOFT.low), -1.1), W.at(l0, y(LOFT.low), -1.1), W.at(l0, y(LOFT.low)), STRAW)
  for (const [s, turn] of [[l0, 1], [l1, -1]] as const) {
    const [p, q] = turn > 0 ? [-1.1, 0] : [0, -1.1]
    k.quad('planks', W.at(s, y(LOFT.low), p), W.at(s, y(LOFT.low), q), W.at(s, y(LOFT.high), q), W.at(s, y(LOFT.high), p), INNER)
  }
  bale(k, [west + 0.75, y(LOFT.low), middle - 0.25], Math.PI / 2, whole, 0.85)
  bale(k, [west + 0.8, y(LOFT.low + 0.38), middle - 0.1], Math.PI / 2 + 0.1, whole, 0.8)
  for (const s of [l0 - 0.08, l1 + 0.08]) k.block('painted', W, s - 0.08, s + 0.08, y(LOFT.low - 0.16), y(LOFT.high + 0.16), 0, 0.06, TRIM)
  for (const up of [LOFT.low - 0.08, LOFT.high + 0.08]) k.block('painted', W, l0, l1, y(up - 0.08), y(up + 0.08), 0, 0.06, TRIM)
  const beamAt = 6.9
  beam(k, 'wood', [west + 1, y(beamAt), middle], [west - 1.5, y(beamAt), middle], 0.16, 0.2, SLEEPER)
  beam(k, 'wood', [west, y(beamAt - 0.7), middle], [west - 0.95, y(beamAt - 0.05), middle], 0.1, 0.1, SLEEPER)
  const clay = new Clay(whole ? 1 : 0.6)
  clay.within(stand([west - 1.25, y(beamAt - 0.32), middle], Math.PI / 2), () => {
    clay.ball('shiny', [0, 0, 0], [0.035, 0.15, 0.15], IRON, 10)
    clay.bar('plain', [0, 0.1, 0], [0, 0.24, 0], 0.016, IRON)
    clay.bar('plain', [0, 0, 0.14], [0, -2.18, 0.14], 0.016, '#a58a62', 4)
    clay.bar('plain', [0, 0, -0.14], [0.02, -5.6, -0.2], 0.014, '#a58a62', 4)
  })
  const hung = y(beamAt - 2.85)
  bale(k, [west - 1.39, hung, middle], Math.PI / 2 + 0.35, true)
  for (const s of [-0.24, 0.24]) beam(k, 'plain', [west - 1.39, y(beamAt - 2.25), middle], [west - 1.39 + s * 0.35, hung + 0.37, middle + s], 0.022, 0.022, '#a58a62')

  // the other three sides, with two small windows in each of the long ones
  const sides: readonly [Spot, Spot, boolean][] = [[[west, north], [east, north], true], [[east, north], [east, south], false], [[east, south], [west, south], true]]
  for (const [p, q, long] of sides) {
    const side = wall(p, q)
    k.face('brick', side, 0, side.length, y(-0.5), y(foot), 0.03, BRICK)
    const windows = long ? [3.9, 10.1].map((s): Opening => ({ s, w: 1, y0: y(1.9), y1: y(2.95), nx: 2, ny: 2, recess: 0.1 })) : []
    k.front('planks', side, y(foot), y(eaves), windows, RED[0])
    for (const { s, y0, y1 } of windows) {
      for (const off of [-0.57, 0.57]) k.block('painted', side, s + off - 0.07, s + off + 0.07, y0 - 0.14, y1 + 0.14, 0, 0.045, TRIM)
      for (const up of [y0 - 0.07, y1 + 0.07]) k.block('painted', side, s - 0.5, s + 0.5, up - 0.07, up + 0.07, 0, 0.045, TRIM)
    }
    if (!long) k.tri('planks', side.at(side.length, y(eaves)), side.at(0, y(eaves)), side.at(half, y(ridge)), RED[1])
    k.face('planks', side, 0.05, side.length - 0.05, y(eaves - 0.16), y(eaves), 0.03, TRIM)
  }
  // corner boards, and the frame of the opening
  for (const s of [0.1, W.length - 0.1]) k.block('painted', W, s - 0.11, s + 0.11, y(foot), y(eaves - 0.1), 0, 0.05, TRIM)
  for (const [p, q] of [[[east, north], [east, south]], [[west, north], [east, north]], [[east, south], [west, south]]] as const) {
    const side = wall(p, q)
    for (const s of [0.1, side.length - 0.1]) k.block('painted', side, s - 0.11, s + 0.11, y(foot), y(eaves - 0.1), 0, 0.05, TRIM)
  }
  for (const s of [a - 0.1, b + 0.1]) k.block('painted', W, s - 0.1, s + 0.1, y(0), y(head + 0.2), -0.2, 0.07, TRIM)
  k.block('painted', W, a, b, y(head), y(head + 0.2), -0.2, 0.07, TRIM)
  k.block('painted', W, 0.2, W.length - 0.2, y(eaves - 0.02), y(eaves + 0.14), 0, 0.045, TRIM)

  // within: boards, a floor deep in straw, three trusses, a manger, a ladder and a wall of bales
  const inside = [[[west, north + 0.15], [east, north + 0.15]], [[east - 0.15, south], [east - 0.15, north]], [[west, south - 0.15], [east, south - 0.15]]] as const
  const facing = [wall(inside[0][1], inside[0][0]), wall(inside[1][0], inside[1][1]), wall(inside[2][0], inside[2][1])]
  // walls that look inwards run the other way round
  for (const [i, side] of facing.entries()) k.face('planks', i === 1 ? wall([east - 0.15, south], [east - 0.15, north]) : side, 0, side.length, y(0), y(eaves), 0, INNER)
  k.tri('planks', [east - 0.15, y(eaves), north], [east - 0.15, y(eaves), south], [east - 0.15, y(ridge), middle], INNER)
  k.cap('straw', rect(west - 0.1, north + 0.12, east - 0.12, south - 0.12), y(foot * 0.2 + 0.03), '#c9a35c')
  for (const u of [3.2, 7.6]) {
    beam(k, 'wood', [u, y(eaves), north + 0.15], [u, y(eaves), south - 0.15], 0.2, 0.26, DARK, 'e')
    for (const s of [-1, 1]) {
      beam(k, 'wood', [u, y(0), middle + s * (half - 0.25)], [u, y(eaves), middle + s * (half - 0.25)], 0.2, 0.2, DARK, 'e')
      beam(k, 'wood', [u, y(eaves - 1), middle + s * (half - 0.3)], [u, y(eaves), middle + s * (half - 1.4)], 0.12, 0.14, DARK, 'e')
      beam(k, 'wood', [u, y(eaves), middle + s * half], [u, y(ridge - 0.25), middle], 0.16, 0.2, DARK, 'e')
    }
  }
  const floor = y(foot * 0.2 + 0.03)
  for (let row = 0; row < 4; row++) for (let n = 0; n < 6 - row; n++) for (let deep = 0; deep < (row < 2 ? 2 : 1); deep++) {
    bale(k, [8.6 + deep * 0.52 + row * 0.1, floor + row * 0.385, middle - 2.6 + n * 1.03 + row * 0.45], Math.PI / 2 + ((n * 7 + row * 3) % 5 - 2) * 0.03, whole && !deep)
  }
  for (const [u, v, turn, up] of [[1.9, -9.5, 0.3, 0], [2.6, -9.1, 0.1, 0], [2.3, -9.35, 0.5, 0.385], [0.8, -16.7, 1.2, 0], [4.3, -16.9, 0, 0]] as const) bale(k, [u, floor + up, v], turn, whole)
  for (const s of [-0.22, 0.22]) beam(k, 'wood', [6.6, floor, -16 + s], [7.5, y(eaves + 0.9), -16 + s], 0.05, 0.08, '#a58a62', 'e')
  for (let i = 1; i < 12; i++) beam(k, 'wood', [6.6 + i * 0.075, floor + i * 0.43, -16.22], [6.6 + i * 0.075, floor + i * 0.43, -15.78], 0.035, 0.035, '#a58a62', 'e')
  clay.bar('plain', [2.6, y(eaves + 0.1), middle], [2.6, y(3.42), middle], 0.014, IRON, 4)
  clay.turned('shiny', [2.6, middle], [[0.24, y(3.2)], [0.08, y(3.4)], [0.05, y(3.48)]], '#3c5a4a', 14)
  lamps.push({ u: 2.6, v: middle, y: y(3.14), round: true })

  roof(k, y, whole)
  cockerel(clay, [1.6, y(ridge + 0.1), middle])
  clay.raise(work.to, 'own barn', detail.shadows ? {} : { casts: false })
  for (const [hinge, way] of [[[west - 0.1, south - a + 0.02], [-0.52, 0.854]], [[west - 0.1, north + a - 0.02], [-0.45, -0.893]]] as const) door(work, hinge, way)
}

/** Two slopes of ribbed sheet with their undersides, white barge boards, a ridge cap, and gutters. */
function roof(k: Kit, y: (up: number) => number, whole: boolean) {
  const [over, out] = [0.5, 0.42]
  const pitch = (ridge - eaves) / ((south - north) / 2)
  const [u0, u1] = [west - over, east + over]
  const long = Math.hypot(1, pitch) * ((south - north) / 2 + out)
  for (const s of [-1, 1]) {
    const edge = middle + s * ((south - north) / 2 + out)
    const low = eaves - out * pitch + 0.1
    const top = (u: number): Point => [u, y(ridge + 0.1), middle]
    const foot = (u: number): Point => [u, y(low), edge]
    const spots: Spot[] = [[u0, 0], [u1, 0], [u1, long], [u0, long]]
    if (s > 0) k.quad('sheet', foot(u0), foot(u1), top(u1), top(u0), SHEET, spots)
    else k.quad('sheet', foot(u1), foot(u0), top(u0), top(u1), SHEET, [spots[1], spots[0], spots[3], spots[2]])
    const under = ([a, b, c]: Point): Point => [a, b - 0.07, c]
    if (s > 0) k.quad('wood', under(foot(u1)), under(foot(u0)), under(top(u0)), under(top(u1)), '#5a4638')
    else k.quad('wood', under(foot(u0)), under(foot(u1)), under(top(u1)), under(top(u0)), '#5a4638')
    for (const u of [u0, u1]) beam(k, 'painted', [u, y(low - 0.05), edge], [u, y(ridge + 0.06), middle], 0.06, 0.26, TRIM)
    if (whole) for (let u = u0 + 0.5; u < u1; u += 0.9) beam(k, 'wood', [u, y(low - 0.07), edge - s * 0.02], [u, y(eaves + 0.02), middle + s * (south - north) / 2], 0.07, 0.1, '#5a4638')
    beam(k, 'shiny', [u0, y(low - 0.02), edge + s * 0.07], [u1, y(low - 0.02), edge + s * 0.07], 0.13, 0.11, GALVANISED)
    for (const u of [west + 0.25, east - 0.25]) beam(k, 'shiny', [u, y(0.1), middle + s * ((south - north) / 2 + 0.08)], [u, y(low - 0.05), middle + s * ((south - north) / 2 + 0.1)], 0.08, 0.08, GALVANISED, 'e')
  }
  beam(k, 'sheet', [u0, y(ridge + 0.14), middle], [u1, y(ridge + 0.14), middle], 0.42, 0.07, '#a2a7a8')
}

/** A cockerel that turns with the wind over its four arms. */
function cockerel(clay: Clay, [u, y, v]: Point) {
  clay.within(stand([u, y, v], 0.5), () => {
    clay.bar('plain', [0, -0.1, 0], [0, 1.25, 0], 0.028, IRON, 5)
    for (const [a, b] of [[0.42, 0], [0, 0.42]]) clay.bar('plain', [-a, 0.62, -b], [a, 0.62, b], 0.018, IRON, 4)
    clay.bar('plain', [-0.75, 1.02, 0], [0.7, 1.02, 0], 0.02, IRON, 4)
    clay.plate('plain', [[0.62, 0.92], [0.92, 1.02], [0.62, 1.12]], [-0.012, 0.012], IRON)
    clay.ball('plain', [0, 0.84, 0], [0.06, 0.06, 0.06], IRON, 8)
    const [r, o] = [0.02, IRON]
    // breast and back, neck, head, comb and a tail of three sickles
    clay.tube('plain', [[-0.3, 1.5, 0, r, 0.06], [-0.1, 1.36, 0, r, 0.15], [0.12, 1.36, 0, r, 0.15], [0.27, 1.5, 0, r, 0.09], [0.3, 1.68, 0, r, 0.06]], o, 8, 10)
    clay.ball('plain', [0.33, 1.73, 0], [0.075, 0.062, 0.022], o, 8)
    clay.plate('plain', [[0.39, 1.7], [0.48, 1.71], [0.39, 1.755]], [-0.01, 0.01], o)
    clay.plate('plain', [[0.26, 1.77], [0.4, 1.77], [0.4, 1.85], [0.35, 1.81], [0.31, 1.86], [0.28, 1.81], [0.23, 1.83]], [-0.01, 0.01], o)
    for (const [x, h, t] of [[-0.52, 1.52, 0.045], [-0.58, 1.68, 0.05], [-0.48, 1.84, 0.05]] as const) clay.tube('plain', [[-0.2, 1.42, 0, r, 0.07], [-0.4, h + 0.04, 0, r, t], [x, h - 0.1, 0, r * 0.6, 0.015]], o, 6, 8)
    clay.bar('plain', [0.02, 1.02, 0], [0.04, 1.28, 0], 0.016, o, 4)
  })
}
