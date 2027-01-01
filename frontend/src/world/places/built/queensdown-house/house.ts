import { soffit } from '../../kit/building/classical'
import type { Point, Spot } from '../../kit/building/Faces'
import { arc } from '../../kit/building/Kit'
import { type Wall, wall } from '../../kit/building/Walls'

import { shapeOf, values } from '../../kit/shape'
import type { Work } from '../kind'
import type { Casement, House } from './casements'
import { Clay } from './clay'
import { BAND, BAY, BRICK, CEILING, CREAM, EAVES, FLOOR, GREEN, PLINTH, RANGE, SUNROOM, UPPER, WHITE, WING } from './measures'
import { hipped } from './roof'

const TOP = EAVES - 0.1
/** Sills and heads of the two floors. */
const [LOWER, HIGHER] = [{ y0: 1, y1: 2.7 }, { y0: 4, y1: 5.5 }]
const [OUTER, INNER] = [WING.middle + WING.half, WING.middle - WING.half]

/** A cream wall on a brick foot, whose openings are given by how far along it they are. Doors leave a gap in the foot. */
function cream(k: House, W: Wall, openings: readonly Casement[], top = TOP) {
  const doors = openings.filter(({ y0 }) => y0 < PLINTH).sort((a, b) => a.s - b.s)
  let from = 0
  for (const { s, w, y0 } of doors) {
    if (s - w / 2 > from) k.block('bricks', W, from, s - w / 2, -0.6, PLINTH, -0.02, 0.05, BRICK, 'b')
    k.face('bricks', W, s - w / 2, s + w / 2, -0.6, y0, 0.05, BRICK)
    from = s + w / 2
  }
  k.block('bricks', W, from, W.length, -0.6, PLINTH, -0.02, 0.05, BRICK, 'b')
  k.front('render', W, Math.min(PLINTH, ...doors.map(({ y0 }) => y0)), top, openings, CREAM)
}
/** A pale band that runs along walls between the floors. */
const band = (k: House, line: readonly Spot[], closed = false) => k.sweep('painted', line, [[0, 3.42], [0.045, 3.45], [0.045, 3.58], [0, 3.62]], BAND, closed)

/** A round white tube from one point to another. */
export function tube(k: House, a: Point, b: Point, r: number, colour = WHITE, sides = k.fine ? 6 : 4, finish = 'white') {
  const way = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
  const level = Math.hypot(way[0], way[2])
  const long = Math.hypot(level, way[1])
  const [side, up]: [Point, Point] = level < 0.01 ? [[1, 0, 0], [0, 0, -Math.sign(way[1])]] : [[way[2] / level, 0, -way[0] / level], [-way[0] * way[1] / level / long, level / long, -way[2] * way[1] / level / long]]
  const on = (p: Point, t: number): Point => [p[0] + (side[0] * Math.cos(t) + up[0] * Math.sin(t)) * r, p[1] + (side[1] * Math.cos(t) + up[1] * Math.sin(t)) * r, p[2] + (side[2] * Math.cos(t) + up[2] * Math.sin(t)) * r]
  const out = (t: number): Point => [side[0] * Math.cos(t) + up[0] * Math.sin(t), side[1] * Math.cos(t) + up[1] * Math.sin(t), side[2] * Math.cos(t) + up[2] * Math.sin(t)]
  for (let i = 0; i < sides; i++) {
    const [t0, t1] = [i / sides * Math.PI * 2, (i + 1) / sides * Math.PI * 2]
    k.quad(finish, on(a, t0), on(a, t1), on(b, t1), on(b, t0), colour, [[t0 * r, 0], [t1 * r, 0], [t1 * r, long], [t0 * r, long]], [out(t0), out(t1), out(t1), out(t0)])
  }
}

/** Three white tubes on posts, as on the deck of a ship. */
function shipRail(k: House, line: readonly Spot[], y: number, high = 0.85) {
  line.forEach((a, i) => {
    tube(k, [a[0], y, a[1]], [a[0], y + high, a[1]], 0.022)
    if (i) for (const h of [0.34, 0.6, 0.86]) tube(k, [line[i - 1][0], y + h * high / 0.86, line[i - 1][1]], [a[0], y + h * high / 0.86, a[1]], h > 0.8 ? 0.026 : 0.018)
  })
}

/** A round bay of two storeys, glazed all the way round on both. */
function bay(k: House, u: number) {
  const ring = arc([u, WING.front], BAY.radius, BAY.sweep, -BAY.sweep, BAY.faces)
  const right = u > 0
  for (let i = 0; i < BAY.faces; i++) {
    const W = wall(ring[i], ring[i + 1])
    const sash = { s: W.length / 2, w: 0.85, lights: 1, sill: false }
    k.run(W, 0.02, W.length - 0.02, 3.9)
    k.run(W, 0.02, W.length - 0.02, 0.96)
    cream(k, W, [{ ...sash, ...LOWER, bars: 4, within: right }, { ...sash, ...HIGHER, bars: 3, floor: 1, ...(right ? i === 4 : i === 1) && { ajar: [0] } }])
  }
  // the short walls that join it to the wing
  for (const [a, b] of [[[ring[0][0], WING.front - 0.05], ring[0]], [ring[BAY.faces], [ring[BAY.faces][0], WING.front - 0.05]]] as [Spot, Spot][]) cream(k, wall(a, b), [])
  k.sweep('bricks', ring, [[-0.1, 0.9], [0.075, 0.9], [0.075, 1], [-0.1, 1.02]], '#a8654c', false)
  k.sweep('bricks', ring, [[-0.1, 3.9], [0.075, 3.9], [0.075, 4], [-0.1, 4.02]], '#a8654c', false)
  band(k, ring)
}

/** The garden side between the bays: glass doors, and a balcony with round corners over them. */
function middle(k: House) {
  const W = wall([RANGE.half, RANGE.front], [-RANGE.half, RANGE.front])
  const at = (u: number) => RANGE.half - u
  cream(k, W, [
    { s: at(0), w: 1.95, y0: FLOOR, y1: 2.65, lights: 4, bars: 4, sill: false, foot: 0.12 },
    ...[-1.85, 1.85].map((u): Casement => ({ s: at(u), w: 1.1, ...LOWER, lights: 2, bars: 4 })),
    { s: at(0), w: 1.3, y0: 3.62, y1: 5.5, lights: 2, bars: 4, sill: false, floor: 1, foot: 0.1 },
    ...[-1.95, 1.95].map((u): Casement => ({ s: at(u), w: 1.3, ...HIGHER, lights: 2, bars: 3, floor: u < 0 ? 5 : 1, ...(u > 0 && { ajar: [0, 1] }) })),
  ])
  const edge = (by: number): Spot[] => [[1.45 + by, RANGE.front], ...arc([0.8, RANGE.front + 0.75], 0.65 + by, Math.PI / 2, 0, k.fine ? 6 : 3), ...arc([-0.8, RANGE.front + 0.75], 0.65 + by, 0, -Math.PI / 2, k.fine ? 6 : 3), [-1.45 - by, RANGE.front]]
  k.sweep('painted', edge(0), [[-0.02, 3.38], [0.03, 3.4], [0.03, 3.54], [-0.02, 3.56]], BAND, false)
  k.cap('painted', edge(0), 3.56, '#cfc4ab')
  soffit(k, 'painted', edge(0), 3.38, '#b3a88f')
  shipRail(k, edge(-0.07), 3.56)
  // the step before the doors
  k.box('flags', [-1.3, -0.2, RANGE.front], [1.3, FLOOR - 0.02, RANGE.front + 0.45], '#cfc4aa')
  // one small dormer in the tiles
  const [half, front, foot, top] = [0.72, 1.42, 7.25, 8.5]
  const D = wall([half, front], [-half, front])
  k.front('render', D, foot, top, [{ s: half, w: 1.12, y0: foot + 0.38, y1: top - 0.14, lights: 2, bars: 2, floor: 2 } as Casement], CREAM)
  for (const side of [-1, 1]) {
    const S = side > 0 ? wall([half, front - 2], [half, front]) : wall([-half, front], [-half, front - 2])
    k.face('tiles', S, 0, 2, foot, top, 0, '#80483a')
  }
  hipped(k, [-half, half], [front - 2.6, front], top + 0.72, { out: 0.24, inner: 0.02, low: top - 0.02, bent: top + 0.12 })
}

/** A single storey of glass, round at one corner, whose flat roof is a deck for the bedroom above. */
function sunroom(k: House) {
  const { from, to, back, front, high, corner } = SUNROOM
  const bend = arc([to - corner, front - corner], corner, Math.PI / 2, 0, 3)
  const walls: [Spot, Spot, number][] = [[[from, back], [to, back], 3], [[to, back], bend[0], 3], [bend[0], bend[1], 1], [bend[1], bend[2], 1], [bend[2], bend[3], 1], [bend[3], [from, front], 2]]
  for (const [a, b, lights] of walls) {
    const W = wall(a, b)
    cream(k, W, [{ s: W.length / 2, w: W.length - (lights > 1 ? 0.34 : 0.14), y0: 0.72, y1: 2.72, lights, bars: 4, sill: false, floor: 7 }], high)
  }
  const line: Spot[] = [[from, back], [to, back], ...bend, [from, front]]
  k.sweep('painted', line, [[-0.05, high - 0.02], [0.3, high], [0.3, high + 0.2], [-0.4, high + 0.24]], BAND, false)
  k.cap('lead', line, high + 0.23, '#8b867c')
  soffit(k, 'painted', line.map(([u, v]): Spot => [u + (u > from ? 0.28 : 0), v + (v > 0 ? 0.28 : -0.28)]), high - 0.005, '#b3a88f')
  const rim = arc([to - corner, front - corner], corner + 0.1, Math.PI / 2, 0, k.fine ? 5 : 2)
  const rail: Spot[] = [[from + 0.1, back - 0.1], [(from + to) / 2, back - 0.1], [to + 0.1, back - 0.1], [to + 0.1, back + 1.2], ...rim, [(from + to) / 2 - 0.4, front + 0.1], [from + 0.1, front + 0.1]]
  shipRail(k, rail, high + 0.23, 0.9)
}

/** The sides of the wings, and the two short walls that look at each other across the terrace. */
function sides(k: House) {
  const left = wall([-OUTER, WING.front], [-OUTER, WING.back])
  const right = wall([OUTER, WING.back], [OUTER, WING.front])
  const on = (v: number, more: Partial<Casement>): Casement => ({ s: WING.front - v, w: 1.1, ...LOWER, lights: 2, bars: 4, ...more })
  cream(k, left, [on(3, {}), on(-3.3, {}), on(3, { ...HIGHER, bars: 3, floor: 1 }), on(-3.3, { ...HIGHER, bars: 3, floor: 1 })])
  const by = (v: number, more: Partial<Casement>): Casement => ({ ...on(v, more), s: v - WING.back })
  cream(k, right, [by(-3, {}), by(-3, { ...HIGHER, bars: 3, floor: 1 }), by(1.5, { y0: UPPER - 0.05, y1: 5.5, w: 1, bars: 4, sill: false, floor: 1 })])
  for (const W of [wall([-INNER, RANGE.front], [-INNER, WING.front]), wall([INNER, WING.front], [INNER, RANGE.front])]) cream(k, W, [{ s: 1.5, w: 0.75, ...HIGHER, lights: 1, bars: 3, floor: 1 }])
  cream(k, wall([-INNER, WING.back], [-INNER, RANGE.back]), [])
  cream(k, wall([INNER, RANGE.back], [INNER, WING.back]), [])
  for (const [a, b] of [[-OUTER, -8.2], [-4, -INNER], [INNER, 4], [8.2, OUTER]]) cream(k, wall([b, WING.front], [a, WING.front]), [])
  for (const line of [[[-INNER, RANGE.front], [-INNER, WING.front], [-3.98, WING.front]], [[3.98, WING.front], [INNER, WING.front], [INNER, RANGE.front]], [[OUTER, SUNROOM.front], [OUTER, WING.front], [8.22, WING.front]], [[-8.22, WING.front], [-OUTER, WING.front], [-OUTER, 1.1]]] as Spot[][]) band(k, line)
}

/** The side the drive comes to: an oak door in a round brick arch, and the tall window that lights the stairs. */
function entrance(k: House) {
  const at = (from: number) => (u: number) => u - from
  for (const side of [-1, 1]) {
    const from = side * WING.middle - WING.half
    const s = at(from)(side * WING.middle)
    cream(k, wall([from, WING.back], [from + WING.half * 2, WING.back]), [{ s, w: 2.4, y0: 1, y1: 2.5, lights: 4, bars: 3 }, { s, w: 2.4, y0: 4, y1: 5.4, lights: 4, bars: 3, floor: 1 }])
  }
  const W = wall([-RANGE.half, RANGE.back], [RANGE.half, RANGE.back])
  const s = at(-RANGE.half)
  const door = s(-1)
  const part = (from: number, to: number, openings: Casement[]) => cream(k, wall([from, RANGE.back], [to, RANGE.back]), openings)
  part(-RANGE.half, -1.75, [])
  part(-1.75, -0.25, [{ s: 0.75, w: 1.32, y0: FLOOR - 0.05, y1: 2.4, hole: true }, { s: 0.75, w: 1.2, y0: 4.15, y1: 5.4, lights: 2, bars: 3, floor: 1 }])
  part(-0.25, RANGE.half, [{ s: 1.9, w: 1.3, y0: 1.5, y1: 5.3, lights: 2, bars: 9 }])
  // the arch stands out from the wall, and the door lies deep in it
  const [N, spring, out] = [k.fine ? 14 : 8, 2.35, 0.42]
  const round = (r: number, i: number, d: number): Point => W.at(door - Math.cos(i / N * Math.PI) * r, spring + Math.sin(i / N * Math.PI) * r, d)
  for (const [a, b] of [[-1.15, -0.72], [0.72, 1.15]]) k.block('bricks', W, door + a, door + b, -0.6, spring, 0, out, BRICK, 'tb')
  for (let i = 0; i < N; i++) {
    k.quad('bricks', round(0.72, i, out), round(1.15, i, out), round(1.15, i + 1, out), round(0.72, i + 1, out), i % 2 ? '#99563f' : '#ad6a51')
    k.quad('bricks', round(1.15, i, out), round(1.15, i, 0), round(1.15, i + 1, 0), round(1.15, i + 1, out), BRICK)
    k.quad('bricks', round(0.72, i + 1, out), round(0.72, i + 1, 0.03), round(0.72, i, 0.03), round(0.72, i, out), '#8a4b38')
    k.tri('render', W.at(door, spring, 0.03), round(0.72, i, 0.03), round(0.72, i + 1, 0.03), '#bfae8c')
  }
  hall(k, door, W)
  k.box('flags', [-2.3, -0.3, RANGE.back - 1.1], [0.3, 0.14, RANGE.back], '#cfc4aa')
  k.box('flags', [-2, 0.1, RANGE.back - 0.7], [0, FLOOR - 0.05, RANGE.back], '#cfc4aa')
}

/** The front door stands open, and the hall behind it is lit: tiles, a stair, a table with flowers, and coats on their pegs. */
const HALL = { from: -2.5, to: 0.5, back: -1.3, high: 2.9 }
function hall(k: House, door: number, W: Wall) {
  const { from, to, back, high } = HALL
  const [front, floor] = [RANGE.back + 0.02, FLOOR - 0.04]
  const walls: [Spot, Spot][] = [[[from, front], [from, back]], [[from, back], [to, back]], [[to, back], [to, front]]]
  for (const [a, b] of walls) {
    const V = wall(b, a)
    k.face('painted', V, 0, V.length, floor, 1.15, 0, '#8d7a5c')
    k.face('painted', V, 0, V.length, 1.15, high, 0, '#e8d6ae')
    k.face('painted', V, 0, V.length, 1.12, 1.19, 0.02, '#ded0b0')
  }
  // the wall about the doorway, from behind
  for (const [a, b] of [[from, -1.68], [-0.32, to]]) k.quad('painted', [a, floor, front], [b, floor, front], [b, high, front], [a, high, front], '#d8c79f')
  soffit(k, 'painted', [[from, front], [to, front], [to, back], [from, back]], high, '#e6dcc4')
  const size = 0.5
  for (let u = from; u < to - 0.01; u += size) for (let v = front; v < back; v += size) {
    const on = Math.round((u - from) / size + (v - front) / size) % 2
    const [p, q] = [Math.min(to, u + size), Math.min(back, v + size)]
    k.quad('gloss', [u, floor, q], [p, floor, q], [p, floor, v], [u, floor, v], on ? '#2f2b28' : '#d9cfb6')
  }
  // the jambs, and the door itself folded back against the wall on the left of whoever comes in
  for (const s of [door - 0.69, door + 0.69]) k.block('boards', W, s - 0.05, s + 0.05, floor, 2.42, -0.16, 0.05, '#5a3d28')
  k.block('boards', W, door - 0.72, door + 0.72, 2.36, 2.46, -0.16, 0.05, '#5a3d28')
  k.face('render', W, door - 0.72, door + 0.72, 2.4, 2.46, 0.04, '#bfae8c')
  const leaf = -0.36
  k.quad('boards', [leaf, floor + 0.02, front + 0.08], [leaf + 0.14, floor + 0.02, front + 1.28], [leaf + 0.14, 2.38, front + 1.28], [leaf, 2.38, front + 0.08], '#7d5536')
  for (const y of [0.8, 1.9]) k.quad('iron', [leaf - 0.01, y, front + 0.1], [leaf + 0.11, y, front + 1.1], [leaf + 0.11, y + 0.07, front + 1.1], [leaf - 0.01, y + 0.07, front + 0.1], '#1c1a19')
  // stairs that rise along the back
  for (let i = 0; i < 9; i++) {
    const [u, y] = [-0.5 - i * 0.22, floor + 0.2 * (i + 1)]
    k.box('boards', [from, floor, back - 0.85], [u, y, back - 0.02], i % 2 ? '#a87c50' : '#9c7148', 'b')
    k.box('painted', [u - 0.13, y, back - 0.84], [u - 0.1, y + 0.85, back - 0.81], '#e4dcc8', '')
  }
  k.quad('boards', [-0.5, floor + 1.02, back - 0.86], [from, floor + 2.9, back - 0.86], [from, floor + 2.98, back - 0.86], [-0.5, floor + 1.1, back - 0.86], '#6b452b')
  // a round table, a jug of lilac, a lamp whose shade glows, and a picture
  const [tu, tv] = [-2.08, -3]
  k.lathe('boards', tu, tv, [[0.16, floor], [0.04, floor + 0.1], [0.04, floor + 0.7], [0.34, floor + 0.72], [0.34, floor + 0.76], [0, floor + 0.76]], '#6b452b', 10)
  k.lathe('painted', tu + 0.08, tv - 0.1, [[0.06, floor + 0.76], [0.09, floor + 0.88], [0.05, floor + 1]], '#cfd8dc', 8)
  k.lathe('canvas', tu + 0.08, tv - 0.1, [[0.04, floor + 0.98], [0.2, floor + 1.14], [0.16, floor + 1.32], [0, floor + 1.38]], '#b79bd0', 7)
  k.lathe('lampGlass', tu - 0.14, tv + 0.1, [[0.15, floor + 1.08], [0.09, floor + 1.32]], '#ffe9c4', 9)
  k.lathe('gilt', tu - 0.14, tv + 0.1, [[0.07, floor + 0.76], [0.02, floor + 0.82], [0.02, floor + 1.1]], '#b08a4a', 7)
  k.quad('gilt', [-1.1, 1.52, back - 0.03], [-0.36, 1.52, back - 0.03], [-0.36, 2.1, back - 0.03], [-1.1, 2.1, back - 0.03], '#b08a4a')
}

/** The bay on the right has a room behind its glass, for whoever stands in it to watch the horses. */
function room(k: House) {
  const [u, r] = [WING.middle, BAY.radius - 0.24]
  const inner = arc([u, WING.front], r, BAY.sweep, -BAY.sweep, BAY.faces)
  const outer = arc([u, WING.front], BAY.radius - 0.11, BAY.sweep, -BAY.sweep, BAY.faces)
  const [foot, head, paper] = [LOWER.y0, LOWER.y1, '#e6dcc4']
  for (let i = 0; i < BAY.faces; i++) {
    const [I, O] = [wall(inner[i + 1], inner[i]), wall(outer[i + 1], outer[i])]
    const gap = (I.length - 0.78) / 2
    k.face('painted', I, 0, I.length, FLOOR - 0.1, foot, 0, '#cbbd9f')
    k.face('painted', I, 0, I.length, head, CEILING, 0, paper)
    k.face('painted', I, 0, gap, foot, head, 0, paper)
    k.face('painted', I, I.length - gap, I.length, foot, head, 0, paper)
    const [p, q, m, n] = [gap, I.length - gap, O.length / 2 - 0.425, O.length / 2 + 0.425]
    k.quad('painted', I.at(q, foot), I.at(p, foot), O.at(m, foot), O.at(n, foot), '#e0d6c0')
    k.quad('painted', I.at(p, foot), I.at(p, head), O.at(m, head), O.at(m, foot), '#d4c8ae')
    k.quad('painted', I.at(q, head), I.at(q, foot), O.at(n, foot), O.at(n, head), '#d4c8ae')
    k.quad('painted', I.at(p, head), I.at(q, head), O.at(n, head), O.at(m, head), '#c9bda3')
  }
  const back = 0.2
  const floor: Spot[] = [[u + 2.9, back], [u + 2.9, WING.front - 0.1], ...inner, [u - 2.9, WING.front - 0.1], [u - 2.9, back]]
  const boards = [...floor.slice(0, 2), ...outer, ...floor.slice(-2)]
  k.cap('boards', [...boards].reverse(), FLOOR + 0.01, '#7a5638')
  soffit(k, 'painted', floor, CEILING, '#ebe7dc')
  for (const [a, b] of [[[u - 2.9, back], [u + 2.9, back]], [[u + 2.9, back], [u + 2.9, WING.front - 0.1]], [[u - 2.9, WING.front - 0.1], [u - 2.9, back]], [[u + 2.9, WING.front - 0.1], inner[0]], [inner[BAY.faces], [u - 2.9, WING.front - 0.1]]] as [Spot, Spot][]) {
    const W = wall(b, a)
    k.face('painted', W, 0, W.length, FLOOR, CEILING, 0, paper)
  }
  // curtains drawn back at either end, a low seat that follows the glass, and a cup of tea
  const pleats = k.fine ? 18 : 6
  for (const side of [0, 1]) for (let i = 0; i < pleats; i++) {
    const t = (side ? -1 : 1) * (BAY.sweep + 0.02 - i * (0.34 / pleats))
    const spot = (a: number, by: number): Point => [u + Math.sin(a) * by, 0, WING.front + Math.cos(a) * by]
    const [p, q] = [spot(t, r - (i % 2 ? 0.05 : 0.1)), spot(t - (side ? -1 : 1) * 0.34 / pleats, r - (i % 2 ? 0.1 : 0.05))]
    const up = ([x, , z]: Point, y: number): Point => [x, y, z]
    const four: [Point, Point, Point, Point] = [up(p, 0.4), up(q, 0.4), up(q, 3.02), up(p, 3.02)]
    if (side) k.quad('canvas', ...four, '#a06a58')
    else k.quad('canvas', four[1], four[0], four[3], four[2], '#a06a58')
  }
  const seat = (by: number) => arc([u, WING.front], by, BAY.sweep, -BAY.sweep, 10)
  const [near, far] = [seat(r - 0.5), seat(r)]
  for (let i = 0; i < 10; i++) {
    const up = ([x, z]: Spot, y: number): Point => [x, y, z]
    k.quad('canvas', up(far[i + 1], 0.78), up(near[i + 1], 0.8), up(near[i], 0.8), up(far[i], 0.78), '#6c7d5e')
    k.quad('painted', up(near[i], FLOOR), up(near[i + 1], FLOOR), up(near[i + 1], 0.8), up(near[i], 0.8), '#c8baa0')
  }
}

/** What makes it somebody's seat: cushions, this morning's paper, field glasses and a mug that steams. */
function seat(work: Work) {
  const [u, v] = [WING.middle, WING.front]
  const c = new Clay()
  const spot = (t: number, by: number, y: number): Point => [u + Math.sin(t) * by, y, v + Math.cos(t) * by]
  // cushions lean against the wall under the glass, each in a stuff of its own, with a button
  for (const [t, wide, colour, edge] of [[-1.02, 0.22, '#b0604f', '#e6d3b0'], [-0.78, 0.19, '#6c8a96', '#e9e0cc'], [0.26, 0.21, '#d3b677', '#7a5a34'], [0.94, 0.22, '#6f8a62', '#e9e0cc']] as const) {
    const [x, y, z] = spot(t, 1.72, 0.98)
    const [s, q] = [Math.sin(t), Math.cos(t)]
    c.skin([-1, -0.94, -0.6, 0, 0.6, 0.94, 1].map((h) => ({ at: [x + s * h * 0.05, y - 0.03 + h * wide * 0.86, z + q * h * 0.05] as const, wide: wide * (Math.abs(h) > 0.95 ? 0.86 : 0.9 + 0.08 * Math.abs(h)), high: 0.018 + 0.1 * (1 - h * h) })), colour, work.whole ? 14 : 8, [q, 0, -s])
    c.ball([x - s * 0.1, y, z - q * 0.1], [0.011, 0.011, 0.011], edge, 6) // a button in its middle
  }
  // the paper, folded open and laid down when the horses came: grey columns, and nothing that anybody could read
  const P = spot(-0.36, 1.5, 0.815)
  const turn = 0.5
  const on = (x: number, z: number, y = 0): Point => [P[0] + x * Math.cos(turn) + z * Math.sin(turn), P[1] + y, P[2] + z * Math.cos(turn) - x * Math.sin(turn)]
  c.sheet([on(-0.28, 0.2), on(0, 0.2, 0.03), on(0, -0.2, 0.03), on(-0.28, -0.2)], '#e9e4d6').sheet([on(0, 0.2, 0.03), on(0.28, 0.2, 0.012), on(0.28, -0.2, 0.012), on(0, -0.2, 0.03)], '#f0ebdd')
  for (const x0 of [-0.26, -0.13, 0.02, 0.15]) for (let n = 0; n < (work.whole ? 9 : 0); n++) {
    const lift = (x: number) => (x < 0 ? 0.034 + x * 0.107 : 0.034 - x * 0.064)
    const z = 0.13 - n * 0.034
    c.sheet([on(x0, z, lift(x0)), on(x0 + 0.1, z, lift(x0 + 0.1)), on(x0 + 0.1, z - 0.014, lift(x0 + 0.1)), on(x0, z - 0.014, lift(x0))], '#8d8a84')
  }
  // field glasses on the sill, and the mug
  const lens = spot(-0.09, 1.92, 1.005)
  for (const x of [-0.045, 0.045]) c.skin([[0, 0.036], [0.05, 0.038], [0.07, 0.03], [0.15, 0.026], [0.16, 0.021], [0.19, 0.023], [0.191, 0.016], [0.18, 0.002]].map(([y, wide]) => ({ at: [lens[0] + x * (1 - y), lens[1] + y, lens[2]] as const, wide, high: wide })), '#26211f', work.whole ? 12 : 6)
  c.limbOf([lens[0] - 0.04, lens[1] + 0.09, lens[2]], [lens[0] + 0.04, lens[1] + 0.09, lens[2]], 0.014, 0.014, '#8a6a3c', 6)
  c.skin(Array.from({ length: 9 }, (_, i) => ({ at: [lens[0] + 0.05 + Math.sin(i / 8 * 3.14) * 0.13, lens[1] + 0.012, lens[2] - 0.03 - i * 0.012] as const, wide: 0.007, high: 0.005 })), '#5a3a22', 5, [0, 1, 0])
  const cup = spot(-0.37, 1.9, 1)
  c.skin([{ at: [cup[0], 1.005, cup[2]], wide: 0.045, high: 0.045 }, { at: [cup[0], 1.06, cup[2]], wide: 0.05, high: 0.05 }, { at: [cup[0], 1.12, cup[2]], wide: 0.05, high: 0.05 }, { at: [cup[0], 1.121, cup[2]], wide: 0.043, high: 0.043 }, { at: [cup[0], 1.1, cup[2]], wide: 0.042, high: 0.042, colour: '#6a3d1e' }, { at: [cup[0], 1.099, cup[2]], wide: 0.002, high: 0.002, colour: '#6a3d1e' }], '#4f7596', work.whole ? 16 : 9)
  c.skin(Array.from({ length: 7 }, (_, i) => ({ at: [cup[0] + 0.046 + Math.sin(i / 6 * Math.PI) * 0.032, 1.03 + i / 6 * 0.06, cup[2]] as const, wide: 0.008, high: 0.007 })), '#4f7596', 6, [0, 0, 1])
  work.to.add(c.build(), { name: 'own seat', frame: 'building', finish: 'skin', casts: true, receives: true })
  // its steam, on a sheet that stands across the room
  const [position, across]: number[][] = [[], []]
  for (const [a, b] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) {
    position.push(cup[0] + a * 0.11, 1.12 + b * 0.42, cup[2] - a * 0.03)
    across.push(10 + a, b)
  }
  // and the first fire of the day, over the middle chimney, going away with what little wind there is
  for (const turn of [0.3, 1.9]) for (let n = 0; n < 5; n++) for (const [a, b] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) {
    const t = (n + b) / 5
    const wide = a * (0.25 + 1.5 * t)
    position.push(-2.2 - 4.4 * t * t + Math.cos(turn) * wide, 14.6 + 6.4 * t, -1.25 - 1.2 * t * t + Math.sin(turn) * wide)
    across.push(10 + a, t)
  }
  work.to.add(shapeOf({ position: values(position, 3), across: values(across, 2) }), { name: 'steam', frame: 'building', finish: 'jet' })
}

/** The house, from its brick foot to the eaves. */
export function house(k: House, work: Work) {
  const { lamps } = work
  k.group = 'own house'
  bay(k, -WING.middle)
  bay(k, WING.middle)
  middle(k)
  sides(k)
  sunroom(k)
  entrance(k)
  room(k)
  seat(work)
  // dark and solid within, or the low sun would shine right through the house and out at its back
  k.group = 'own core'
  k.box('lead', [-OUTER + 0.3, 0, WING.back + 0.3], [-INNER - 0.3, TOP, WING.front - 0.3], '#3a342c', '')
  k.box('lead', [-INNER - 0.3, 0, HALL.back + 0.1], [INNER - 0.1, TOP, RANGE.front - 0.3], '#3a342c', '')
  k.box('lead', [-INNER - 0.3, HALL.high + 0.1, RANGE.back + 0.3], [INNER - 0.1, TOP, HALL.back + 0.1], '#3a342c', '')
  k.box('lead', [HALL.to + 0.1, 0, RANGE.back + 0.3], [INNER - 0.1, HALL.high + 0.1, HALL.back + 0.1], '#3a342c', '')
  k.box('lead', [-INNER - 0.3, 0, RANGE.back + 0.3], [HALL.from - 0.1, HALL.high + 0.1, HALL.back + 0.1], '#3a342c', '')
  k.box('lead', [INNER + 0.3, 0, WING.back + 0.3], [OUTER - 0.3, TOP, 0.1], '#3a342c', '')
  k.box('lead', [INNER + 0.3, CEILING + 0.1, 0.1], [OUTER - 0.3, TOP, WING.front - 0.3], '#3a342c', '')
  // two lanterns beside the front door
  for (const u of [-2.45, 0.45]) {
    const v = RANGE.back - 0.16
    k.box('iron', [u - 0.03, 2.62, v], [u + 0.03, 2.68, v + 0.18], GREEN, '')
    k.lathe('iron', u, v, [[0.03, 2.5], [0.2, 2.5], [0.02, 2.66]], GREEN, 6)
    lamps.push({ u, y: 2.26, v, round: false })
  }
  k.box('bricks', [-OUTER - 0.05, -0.7, WING.back], [-OUTER, 0.1, WING.front], BRICK)
}
