import type { Point, Spot } from '../../kit/building/Faces'
import type { Kit } from '../../kit/building/Kit'
import { type Wall, wall } from '../../kit/building/Walls'
import { shapeOf, values } from '../../kit/shape'
import type { Work } from '../kind'
import type { Baker } from './bake'
import { BAND, band, BEHIND, CEILING, CHEEK, edge, FLOOR, LEDGE, PIERS, PODIUM, POOL, POST, ROOF, ROOMS, STAIR, SUITE, UNDER } from './measures'

// The long concrete band, bent like an open book, on its piers of split stone; the glass rooms under it; and the dark box on its roof.

export const [CONCRETE, CEDAR, BRONZE, DARK, STONE, PALE, WALNUT] = ['#b9b0a2', '#a9774f', '#2e2824', '#2b2523', '#a87f60', '#bfb29c', '#5a3d2b']
/** Concrete where it hangs over lamps, whose light would turn it yellow. */
const SHADE = '#7d7470'
type Span = readonly [from: number, to: number]
/** A box from its spans, closed on every side. */
export const put = (k: Kit, stuff: string, [u0, u1]: Span, [y0, y1]: Span, [v0, v1]: Span, colour: string, skip = '') => k.box(stuff, [u0, y0, v0], [u1, y1, v1], colour, skip)

/** Flat sheets of glass, which have a finish of their own. */
export class Panes {
  private readonly position: number[] = []
  private readonly normal: number[] = []

  upright([u0, v0]: Spot, [u1, v1]: Spot, [y0, y1]: Span) {
    const long = Math.hypot(u1 - u0, v1 - v0)
    const n = [-(v1 - v0) / long, 0, (u1 - u0) / long]
    for (const [u, y, v] of [[u0, y0, v0], [u1, y0, v1], [u1, y1, v1], [u0, y0, v0], [u1, y1, v1], [u0, y1, v0]]) {
      this.position.push(u, y, v)
      this.normal.push(...n)
    }
  }

  raise({ to }: Work) {
    to.add(shapeOf({ position: values(this.position, 3), normal: values(this.normal, 3) }), { name: 'own glass', frame: 'building', finish: 'clear' })
  }
}

/** The two halves of an outline of five points, each of four, as the fold cuts it: back left, back right, front right, front left. */
const halves = ([a, b, c, f, d]: readonly Spot[]): Spot[][] => {
  const m: Spot = [f[0], a[1]]
  return [[a, m, f, d], [m, b, c, f]]
}
/** The top or the underside of something as long as the band. */
function sheet(k: Kit, stuff: string, outline: readonly Spot[], y: number, colour: string, up: boolean) {
  for (const [a, b, c, d] of halves(outline)) {
    const at = ([u, v]: Spot): Point => [u, y, v]
    if (up) k.quad(stuff, at(d), at(c), at(b), at(a), colour)
    else k.quad(stuff, at(a), at(b), at(c), at(d), colour)
  }
}

/** A bar along a wall, with its back to it as well: everything here is seen from both sides. */
function bar(k: Kit, W: Wall, s0: number, s1: number, [y0, y1]: Span, half: number, colour: string, skip = '') {
  k.block('bronze', W, s0, s1, y0, y1, -half, half, colour, skip)
  k.quad('bronze', W.at(s0, y0, -half), W.at(s1, y0, -half), W.at(s1, y1, -half), W.at(s0, y1, -half), colour)
}

/** Panes between two spots, in thin dark frames. */
function glazed(k: Kit, panes: Panes, a: Spot, b: Spot, [y0, y1]: Span, many: number, { last = true, open = [] as readonly number[] } = {}) {
  const W = wall(a, b)
  const T = 0.03
  for (let i = 0; i < many + (last ? 1 : 0); i++) bar(k, W, W.length * i / many - T, W.length * i / many + T, [y0, y1], 0.06, BRONZE, 'bt')
  for (const ends of [[y0, y0 + 0.07], [y1 - 0.08, y1]] as const) bar(k, W, 0, W.length, ends, 0.06, BRONZE)
  for (let i = 0; i < many; i++) if (!open.includes(i)) panes.upright(W.spot(W.length * i / many), W.spot(W.length * (i + 1) / many), [y0, y1])
  return W
}

function theBand(k: Kit, panes: Panes, { detail: { mouldings } }: Work) {
  const c = mouldings ? 0.035 : 0
  const outline = band()
  const side = (low: number, high: number) => k.sweep('concrete', outline, c ? [[-c, low], [0, low + c], [0, high - c], [-c, high]] : [[0, low], [0, high]], CONCRETE)
  // the floor, boarded underneath, with a shadow line between boards and concrete
  side(UNDER, FLOOR)
  sheet(k, 'concrete', band(c), FLOOR, CONCRETE, true)
  sheet(k, 'concrete', band(c), UNDER, SHADE, false)
  sheet(k, 'cedar', band(0.22), UNDER - 0.03, CEDAR, false)
  k.sweep('bronze', band(0.22), [[0, UNDER - 0.03], [0, UNDER]], DARK)
  // the roof: concrete round a field of pale pavers, a strip of gravel between, and the ceiling under it
  side(CEILING, ROOF)
  sheet(k, 'concrete', band(c), CEILING, SHADE, false)
  sheet(k, 'cedar', band(0.25, 0.25, CHEEK + 0.1), CEILING - 0.03, '#b98a62', false)
  const rim = band(0.34)
  sheet(k, 'gravel', rim, ROOF - 0.05, '#8d7e6e', true)
  halves(outline).forEach((outer, i) => { // the rim itself
    const inner = halves(rim)[i]
    for (const [p, q] of i ? [[0, 1], [1, 2], [2, 3]] : [[3, 0], [0, 1], [2, 3]]) k.quad('concrete', [inner[p][0], ROOF, inner[p][1]], [inner[q][0], ROOF, inner[q][1]], [outer[q][0], ROOF, outer[q][1]], [outer[p][0], ROOF, outer[p][1]], CONCRETE)
  })
  sheet(k, 'slabs', band(0.95), ROOF + 0.02, '#c9bda8', true)
  k.sweep('slabs', band(0.95), [[0, ROOF - 0.05], [0, ROOF + 0.02]], '#a89c88')
  // the walls that close it at both ends, like those of a tube
  for (const [u0, u1] of [[BAND.u[0], BAND.u[0] + CHEEK], [BAND.u[1] - CHEEK, BAND.u[1]]] as const) {
    const [a, b] = [edge(u0), edge(u1)]
    const corner = (u: number, v: number, y: number): Point => [u, y, v]
    k.quad('concrete', corner(u0, BAND.back, FLOOR), corner(u0, a, FLOOR), corner(u0, a, CEILING), corner(u0, BAND.back, CEILING), CONCRETE)
    k.quad('concrete', corner(u1, b, FLOOR), corner(u1, BAND.back, FLOOR), corner(u1, BAND.back, CEILING), corner(u1, b, CEILING), CONCRETE)
    k.quad('concrete', corner(u0, a, FLOOR), corner(u1, b, FLOOR), corner(u1, b, CEILING), corner(u0, a, CEILING), CONCRETE)
    k.quad('concrete', corner(u1, BAND.back, FLOOR), corner(u0, BAND.back, FLOOR), corner(u0, BAND.back, CEILING), corner(u1, BAND.back, CEILING), CONCRETE)
  }
  // glass from end to end on both of its long sides
  const y: Span = [FLOOR, CEILING - 0.03]
  const [, , right, fold, left] = band(LEDGE, LEDGE, CHEEK)
  glazed(k, panes, fold, left, y, 6)
  glazed(k, panes, right, fold, y, 7, { last: false })
  const back = BAND.back + BEHIND
  glazed(k, panes, [BAND.u[0] + CHEEK, back], [BAND.u[1] - CHEEK, back], y, 13)
  // the rails of the ledge, without a frame. Where the stair comes up there is none
  const line = band(0.12, 0.12, CHEEK).slice(2)
  const rail = (a: Spot, b: Spot) => {
    panes.upright(b, a, [FLOOR, FLOOR + 1.05])
    const W = wall(a, b)
    bar(k, W, 0, W.length, [FLOOR, FLOOR + 0.08], 0.03, BRONZE)
    bar(k, W, 0, W.length, [FLOOR + 1.05, FLOOR + 1.075], 0.015, '#5b4a3a')
  }
  const onLine = (u: number): Spot => [u, edge(u) - 0.12]
  rail(line[0], onLine(STAIR.u[0] + 0.1))
  rail(onLine(STAIR.u[0] - 1.35), line[1])
  rail(line[1], line[2])
  // a slim post under the left end, which so flies out four metres further
  put(k, 'bronze', [POST.u - 0.2, POST.u + 0.2], [0, UNDER - 0.03], [POST.v - 0.2, POST.v + 0.2], BRONZE, 'bt')
}

/** The low stone floor that all stands on. The pool is cut out of it. */
function podium(k: Kit) {
  const [l, r, back, front] = [-13.7, 14, BAND.back, 1]
  const gap = 0.13
  const parts = [[[l, POOL.u[0]], [back, front]], [[POOL.u[0], POOL.u[1]], [back, POOL.v[0]]], [[POOL.u[1], r], [back, front]]] as const
  for (const [u, v] of parts) put(k, 'slabs', u, [PODIUM - gap, PODIUM], v, PALE, 'b')
  // it floats a hand over the sand, on a foot set back
  for (const [u, v] of [[[l + 0.35, r - 0.35], [back + 0.35, POOL.v[0]]], [[l + 0.35, POOL.u[0]], [POOL.v[0], front - 0.35]], [[POOL.u[1], r - 0.35], [POOL.v[0], front - 0.35]]] as const) put(k, 'concrete', u, [-1.4, PODIUM - gap], v, '#6f675d', 'b')
  for (const [u, v] of parts) k.quad('concrete', [u[0], PODIUM - gap, v[0]], [u[1], PODIUM - gap, v[0]], [u[1], PODIUM - gap, v[1]], [u[0], PODIUM - gap, v[1]], '#8b8276')
  for (const [u, v] of [[[l + 0.3, POOL.u[0]], front - 0.3], [[POOL.u[1], r - 0.3], front - 0.3]] as const) put(k, 'lamp', u, [PODIUM - gap - 0.05, PODIUM - gap - 0.01], [v - 0.05, v], '#ffcf98')
  for (const [u0, u1, v, n] of [[-12.4, -10.6, front, 1], [12.5, 13.8, front, 1]] as const) for (let i = 0; i < n + 2; i++) put(k, 'slabs', [u0, u1], [0, PODIUM * (1 - (i + 1) / 4)], [v + i * 0.36, v + i * 0.36 + 0.36], PALE, 'b') // steps
}

function piers(k: Kit) {
  for (const { u, v, top } of PIERS) put(k, 'stone', u, [-0.4, top], v, STONE, 'b')
}

/** The glass rooms on the ground, seven panes wide. Three stand open. */
function ground(k: Kit, panes: Panes) {
  const { u: [l, r], front, back } = ROOMS
  const y: Span = [PODIUM, UNDER - 0.03]
  const wide = (r - l) / 7
  glazed(k, panes, [r, front], [l, front], y, 7, { open: [3, 4] })
  for (const [s, out] of [[3.12, 0.13], [2.2, 0.13], [5.08, 0.13]] as const) { // the leaves that have slid aside
    const u = l + wide * (7 - s)
    k.box('bronze', [u - 0.03, y[0], front - out - 0.04], [u + 0.03, y[1], front - out + 0.04], BRONZE)
  }
  glazed(k, panes, [l, back], [r, back], y, 7)
  glazed(k, panes, [l, front], [l, back], y, 3, { last: false })
  glazed(k, panes, [r, back], [r, front], y, 3, { last: false })
}

/** The box on the roof, of blackened bronze, open to the front and to the plain behind. */
function suite(k: Kit, panes: Panes) {
  const { u: [l, r], solid, back, glass, floor, roof, y: [y0, y1, y2, y3] } = SUITE
  put(k, 'panels', [l, r], [y0, y1], [back, floor], DARK)
  put(k, 'panels', [l, r], [y2, y3], [back - 0.3, roof], DARK)
  put(k, 'panels', [l, solid], [y1, y2], [back, -2.7], DARK, 'bt')
  put(k, 'panels', [r - 0.5, r], [y1, y2], [back, -1.7], DARK, 'bt')
  k.quad('cedar', [solid, y2 - 0.01, back], [r - 0.5, y2 - 0.01, back], [r - 0.5, y2 - 0.01, roof - 0.15], [solid, y2 - 0.01, roof - 0.15], '#b98a62')
  put(k, 'bronze', [l + 0.1, r - 0.1], [y3, y3 + 0.05], [back - 0.2, roof - 0.1], '#3a332e') // the sheet on it
  const y: Span = [y1, y2]
  glazed(k, panes, [r - 0.5, glass], [solid, glass], y, 3)
  glazed(k, panes, [solid, back + 0.1], [r - 0.5, back + 0.1], y, 3)
  panes.upright([solid, floor - 0.1], [r - 0.5, floor - 0.1], [y1, y1 + 0.95])
}

/** Treads of walnut that float down along the front, each on one thin rod. */
function stair(k: Kit) {
  const { u: [u0, u1], v: [v0, v1], treads } = STAIR
  const [rise, going] = [(FLOOR - POOL.y) / (treads + 1), (u1 - u0) / treads]
  put(k, 'concrete', [u0 - 1.35, u0], [FLOOR - 0.3, FLOOR], [edge(u0) - 0.5, v1], CONCRETE) // the landing
  for (let i = 0; i < treads; i++) {
    const [u, y] = [u0 + going * i, FLOOR - rise * (i + 1)]
    put(k, 'walnut', [u, u + going * 1.08], [y - 0.07, y], [v0, v1], '#7a523a')
    put(k, 'bronze', [u + going / 2 - 0.011, u + going / 2 + 0.011], [0.9, y - 0.07], [v0 + 0.8, v0 + 0.822], '#8a6c4c', 'bt')
    put(k, 'bronze', [u + going / 2 - 0.011, u + going / 2 + 0.011], [y, y + 0.95], [v1 - 0.05, v1 - 0.03], '#8a6c4c', 'bt')
  }
  const at = (t: number, up: number, v: number): Point => [u0 + (u1 - u0) * t, FLOOR - rise + (rise - (FLOOR - POOL.y)) * t + up, v]
  for (const [a, b] of [[v1 - 0.06, v1 - 0.02]]) { // the rail
    k.quad('bronze', at(0, 0.95, b), at(1, 0.95, b), at(1, 1, b), at(0, 1, b), '#8a6c4c')
    k.quad('bronze', at(1, 0.95, a), at(0, 0.95, a), at(0, 1, a), at(1, 1, a), '#8a6c4c')
    k.quad('bronze', at(0, 1, b), at(1, 1, b), at(1, 1, a), at(0, 1, a), '#8a6c4c')
  }
}

export function house(work: Work, { k }: Baker) {
  const panes = new Panes()
  k.group = 'own house'
  k.fine = work.detail.mouldings
  theBand(k, panes, work)
  podium(k)
  piers(k)
  ground(k, panes)
  suite(k, panes)
  stair(k)
  panes.raise(work)
}
