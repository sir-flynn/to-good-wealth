import type { Point, Spot } from '../../kit/building/Faces'
import { type Wall, wall } from '../../kit/building/Walls'
import type { Kit } from '../../kit/building/Kit'
import { chance } from '../../kit/random'
import { shapeOf, values } from '../../kit/shape'
import type { Work } from '../kind'
import { rect } from '../curves'
import { DRESSED, fire, IRON, laden, type Lancet, OAK, pierced, pillow, SLATE, SNOW, STONE, surface } from './build'
import { COURT, FIRE, GATE, HALL, KEEP, TOWERS, WALL } from './measures'
import { smooth } from '../../kit/noise'
import { noise } from './noise'

const random = chance(1291)
/** Where a soft ball of light hangs: u, y, v and its size. */
export const glows: [number, number, number, number][] = []
/** All walls go down so far under the court, into the rock. */
const FOOT = COURT - 4.5
const up = (y: number) => COURT + y
const point = ([u, v]: Spot, y: number): Point => [u, y, v]
/** The four walls of a box, facing outwards: front, its right side, back, its left side as the gate has them. */
const sides = (u0: number, v0: number, u1: number, v1: number): Wall[] => rect(u0, v0, u1, v1).map((a, i, all) => wall(a, all[(i + 1) % 4]))

/** Long and short stones of dressed rock up a corner, on both of its sides. */
function quoins(k: Kit, walls: readonly Wall[], y0: number, y1: number) {
  if (!k.fine) return
  walls.forEach((W, n) => {
    for (let y = y0, i = n; y < y1 - 0.2; y += 0.46, i++) for (const end of [0, 1]) {
      const long = (i + end) % 2 ? 0.92 : 0.5
      const [a, b] = end ? [W.length - long, W.length + 0.035] : [-0.035, long]
      k.face('ashlar', W, a, b, y, Math.min(y1, y + 0.43), 0.035, i % 3 ? DRESSED : '#a99c88')
    }
  })
}

/** Battlements along a wall's outer edge, each with its cap of snow, and a low parapet between them. `skip` keeps some of it free. */
function battlements(k: Kit, W: Wall, y: number, { from = 0, to = W.length, out = 0, high = 1.3, thick = 0.55 } = {}) {
  const count = Math.max(1, Math.round((to - from + 0.9) / 2.3))
  const step = (to - from + 0.9) / count
  k.block('fieldstone', W, from, to, y - 0.05, y + 0.5, out - thick, out, STONE, 'b')
  k.quad('fieldstone', W.at(from, y - 0.05, out - thick), W.at(to, y - 0.05, out - thick), W.at(to, y + 0.5, out - thick), W.at(from, y + 0.5, out - thick), STONE)
  for (let i = 0; i < count; i++) {
    const [a, b] = [from + i * step, from + i * step + step - 0.9]
    k.block('fieldstone', W, a, b, y + 0.5, y + 0.5 + high, out - thick, out, STONE, 'bt')
    k.quad('fieldstone', W.at(a, y + 0.5, out - thick), W.at(b, y + 0.5, out - thick), W.at(b, y + 0.5 + high, out - thick), W.at(a, y + 0.5 + high, out - thick), STONE)
    k.block('ashlar', W, a - 0.06, b + 0.06, y + 0.5 + high, y + 0.62 + high, out - thick - 0.06, out + 0.06, DRESSED)
    cushion(k, W, a - 0.04, b + 0.04, out - thick - 0.04, out + 0.04, y + 0.62 + high, 0.2 + 0.16 * noise(i * 3.3, y + W.length))
    if (i + 1 < count) cushion(k, W, b, b + 0.9, out - thick, out, y + 0.5, 0.24)
  }
}

/** A cap of snow along a wall that runs any way. */
function cushion(k: Kit, W: Wall, a: number, b: number, inner: number, outer: number, y: number, high: number) {
  const p = Math.min(0.13, (b - a) / 3)
  const ring = (grow: number, h: number): Point[] => [W.at(b - grow, h, outer - grow), W.at(a + grow, h, outer - grow), W.at(a + grow, h, inner + grow), W.at(b - grow, h, inner + grow)]
  const rings = k.fine ? [ring(-0.03, y - 0.02), ring(-0.05, y + high * 0.45), ring(p, y + high)] : [ring(0, y - 0.02), ring(p, y + high)]
  for (let r = 1; r < rings.length; r++) for (let i = 0; i < 4; i++) k.quad('snow', rings[r - 1][i], rings[r - 1][(i + 1) % 4], rings[r][(i + 1) % 4], rings[r][i], SNOW)
  const [c, d, e, f] = rings[rings.length - 1]
  k.quad('snow', c, d, e, f, SNOW)
}

/** A narrow slit with the light of a fire in it. */
function slit(k: Kit, W: Wall, s: number, y: number, high = 1.5) {
  k.block('ashlar', W, s - 0.3, s + 0.3, y - 0.18, y + high + 0.18, -0.1, 0.07, DRESSED)
  k.quad('leaded', W.at(s + 0.11, y, 0.085), W.at(s - 0.11, y, 0.085), W.at(s - 0.11, y + high, 0.085), W.at(s + 0.11, y + high, 0.085), fire(random, 0.85), Array.from({ length: 4 }, (): Spot => [0.15, 0]))
}

/** A steep cone of slate under snow, which has slid from parts of it. */
function cone(k: Kit, [u, v]: Spot, r: number, y: number, high: number, seed: number) {
  const sides = k.fine ? 28 : 14
  const profile = [[r * 1.3, y - 0.12], [r * 1.24, y + 0.16], [r * 0.86, y + high * 0.3], [r * 0.43, y + high * 0.64], [0, y + high]] as const
  k.lathe('boards', u, v, [[r * 0.95, y - 0.14], [r * 1.3, y - 0.12]], '#2e241c', sides) // under its eaves
  k.lathe('slate', u, v, profile, SLATE, sides)
  const at = (s: number, t: number): Point => {
    const a = s * Math.PI * 2
    const t1 = 0.012 + t * 0.985
    const i = t1 < 0.3 ? 0 : t1 < 0.64 ? 1 : 2
    const [[r0, y0], [r1, y1]] = [[[1.24 * r, 0.015], [r * 0.86, 0.3]], [[r * 0.86, 0.3], [r * 0.43, 0.64]], [[r * 0.43, 0.64], [0, 1]]][i]
    const f = (t1 - y0) / (y1 - y0)
    const around = Math.cos(a) * 1.7 + seed * 5
    const gone = smooth(0.62, 0.74, noise(around * 1.9, Math.sin(a) * 3.2 + t1 * 5) * 0.8 + 0.26 * t1)
    const deep = 0.4 * Math.sqrt(Math.min(1, t * high / 0.5 + 0.04)) * (0.75 + 0.45 * noise(around * 2.3, t1 * 6 + Math.sin(a) * 3)) * (1 - gone * 1.25) * (1 - 0.55 * t1)
    const R = r0 + (r1 - r0) * f + deep * 0.92 + (t < 0.04 ? 0.1 * noise(around * 5, Math.sin(a) * 6) : 0)
    return [u + Math.sin(a) * R, y + high * t1 + deep * 0.36, v + Math.cos(a) * R]
  }
  surface(k, 'snow', at, k.fine ? 30 : 14, k.fine ? 16 : 6, SNOW, (s, t) => [s * r * 6, t * high])
}

/** A round tower: a foot that spreads, a head that stands out on small corbels, slits with light in them, and a pennant. */
function tower(k: Kit, { at: [u, v], r, high }: { at: Spot; r: number; high: number }, seed: number, rows: readonly (readonly [y: number, from: number, n: number])[]) {
  const sides = k.fine ? 24 : 12
  const top = up(high)
  k.lathe('fieldstone', u, v, [[r * 1.26, FOOT - 3], [r * 1.14, COURT - 1], [r, up(2)], [r * 0.985, top - 2.1]], STONE, sides)
  k.lathe('ashlar', u, v, [[r * 0.985, top - 2.1], [r * 1.07, top - 1.95], [r * 1.07, top - 1.75], [r, top - 1.74], [r, top - 1.3]], DRESSED, sides)
  k.lathe('fieldstone', u, v, [[r * 1.16, top - 1.35], [r * 1.16, top]], STONE, sides)
  if (k.fine) {
    k.lathe('ashlar', u, v, [[r * 1.02, top - 1.36], [r * 1.16, top - 1.35]], '#6d645b', sides)
    for (let i = 0; i < 18; i++) { // corbels
      const a = i / 18 * Math.PI * 2
      const spot = (out: number, aside: number): Spot => [u + Math.sin(a) * out + Math.cos(a) * aside, v + Math.cos(a) * out - Math.sin(a) * aside]
k.block('ashlar', wall(spot(r * 1.16, 0.16), spot(r * 1.16, -0.16)), 0, 0.32, top - 1.8, top - 1.35, -0.5, 0, DRESSED, 't')
    }
  }
  const slits = rows.flatMap(([y, from, n]) => Array.from({ length: n }, (_, i) => [from + i * 50, y] as const))
  for (const [turn, y] of slits) {
    const a = turn * Math.PI / 180
    const out = y > high - 1.3 ? r * 1.16 : r * 0.99
    const [p, q]: Spot[] = [1, -1].map((side) => [u + Math.sin(a) * out + Math.cos(a) * side, v + Math.cos(a) * out - Math.sin(a) * side])
    slit(k, wall(p, q), 1, up(y), y > high - 1.3 ? 0.8 : 1.5)
  }
  cone(k, [u, v], r * 1.06, top, 11, seed)
  k.lathe('iron', u, v, [[0.06, top + 10.6], [0.04, top + 13.6], [0, top + 13.7]], '#2c2a2c', 5)
  // the pennant hangs in the still air, and lifts a little at its end
  const flag = (s: number, t: number): Point => [u + 0.05 + s * 1.9 * 0.86, top + 13.5 - 0.5 * s * s - (1 - t) * 0.95 * (1 - s * 0.8) - 0.1 * Math.sin(s * 5), v + 0.16 * Math.sin(s * 6 + seed) * s + 0.5 * s]
  surface(k, 'canvas', flag, 8, 2, '#7b2f52')
}

/** The square keep: old, thick and tall, under a wooden gallery with light in every window of it. */
function keep(k: Kit) {
  const { at: [u, v], half: h, high } = KEEP
  k.group = 'own keep'
  const walls = sides(u - h, v - h, u + h, v + h)
  const top = up(high)
  for (const W of walls) pierced(k, W, FOOT, top, [
    ...[h - 2.3, h + 2.3].map((s): Lancet => ({ s, w: 1.3, y0: up(14), spring: up(14) + 2.3 })), { s: h, w: 1.3, y0: up(7), spring: up(7) + 2.3 },
  ], random, { deep: 0.55 })
  quoins(k, walls, up(2.5), top - 0.4)
  k.sweep('fieldstone', rect(u - h, v - h, u + h, v + h), [[0.95, FOOT], [0.5, up(1.6)], [0, up(2.7)]], '#857a6e') // its foot is thicker
  // the gallery on its beams
  const g = h + 0.95
  const ring = rect(u - g, v - g, u + g, v + g)
  k.sweep('boards', ring, [[-0.9, top - 0.02], [0, top]], '#2b2019')
  const [floor, sill, lintel, eaves] = [top, top + 1.25, top + 2.85, top + 4]
  const posts = 7
  for (const W of sides(u - g, v - g, u + g, v + g)) {
    k.face('boards', W, 0, W.length, floor, sill, 0, '#5a4030')
    k.face('boards', W, 0, W.length, lintel, eaves, 0, OAK)
    k.block('boards', W, -0.06, W.length + 0.06, floor - 0.12, floor + 0.14, 0, 0.12, '#38271c')
    k.block('boards', W, -0.06, W.length + 0.06, sill - 0.08, sill + 0.06, -0.15, 0.13, '#38271c')
    k.block('boards', W, -0.06, W.length + 0.06, lintel - 0.06, lintel + 0.1, -0.15, 0.1, '#38271c')
    if (k.fine) cushion(k, W, 0, W.length, 0, 0.12, sill + 0.06, 0.07)
    for (let i = 0; i < posts; i++) {
      const [a, b] = [i * W.length / posts, (i + 1) * W.length / posts]
      k.quad('leaded', W.at(b, sill, -0.14), W.at(a, sill, -0.14), W.at(a, lintel, -0.14), W.at(b, lintel, -0.14), fire(random, 0.8), [[-b, sill], [-a, sill], [-a, lintel], [-b, lintel]])
      if (k.fine) k.block('boards', W, (a + b) / 2 - 0.035, (a + b) / 2 + 0.035, sill, lintel, -0.14, -0.04, '#38271c', 'bt')
    }
    for (let i = 0; i <= posts; i++) {
      const s = Math.min(W.length - 0.1, Math.max(0.1, i * W.length / posts))
      k.block('boards', W, s - 0.11, s + 0.11, floor, eaves, -0.14, 0.09, '#3b291d', 'bt')
      if (k.fine && i && i < posts) { // beam ends, and a brace under each
        k.block('boards', W, s - 0.13, s + 0.13, floor - 0.36, floor - 0.02, -0.95, 0.22, '#33241a')
        const brace = (x: number): [Point, Point, Point, Point] => [W.at(x, floor - 1.5, -0.93), W.at(x, floor - 1.3, -0.93), W.at(x, floor - 0.34, -0.06), W.at(x, floor - 0.34, -0.28)]
        const [p, q] = [brace(s - 0.09), brace(s + 0.09)]
        k.quad('boards', q[0], p[0], p[3], q[3], '#33241a')
        k.quad('boards', p[1], p[0], p[3], p[2], '#33241a')
        k.quad('boards', q[0], q[1], q[2], q[3], '#33241a')
      }
    }
  }
  const [e, peak] = [g + 0.95, eaves + 9.6]
  const foot = rect(u - e, v - e, u + e, v + e)
  k.sweep('boards', foot, [[-0.97, eaves - 0.02], [0, eaves - 0.28], [0, eaves - 0.08]], '#3b291d')
  foot.forEach((a, i) => {
    const b = foot[(i + 1) % 4]
    const [p, q]: Point[] = [point(b, eaves - 0.08), point(a, eaves - 0.08)]
    k.tri('slate', p, q, [u, peak, v], SLATE)
    const tip = (corner: Point): Point => [u + (corner[0] - u) * 0.012, peak - 0.1, v + (corner[2] - v) * 0.012]
    laden(k, p, q, tip(q), tip(p), { seed: i + 1, bare: 0.7, thick: 0.46 })
    icicles(k, p, q, 0.4)
  })
  k.lathe('gilt', u, v, [[0.34, peak - 0.3], [0.2, peak + 0.3], [0.3, peak + 0.55], [0.1, peak + 0.85], [0.06, peak + 2.3], [0.2, peak + 2.5], [0.05, peak + 2.75], [0.02, peak + 4]], '#8a6a3c', 8)
  chimney(k, u - 3.4, v + 2.6, eaves + 2, peak - 2.4, 0.8)
}

/** Icicles along an eave, long and short, in clusters. */
function icicles(k: Kit, a: Point, b: Point, every: number) {
  if (!k.fine) return
  const long = Math.hypot(b[0] - a[0], b[2] - a[2])
  for (let s = 0.3; s < long - 0.3; s += every * (0.6 + random() * 0.8)) {
    const deep = (noise(s / 2.2, a[2] + a[0]) - 0.38) * 1.7 * (0.4 + random() * 0.7)
    if (deep > 0.1) k.lathe('gloss', a[0] + (b[0] - a[0]) * s / long, a[2] + (b[2] - a[2]) * s / long, [[0, a[1] - deep], [0.045, a[1] + 0.02]], '#c4d3ea', 4)
  }
}

/** A square stack that glows at its top. */
function chimney(k: Kit, u: number, v: number, y0: number, y1: number, half = 1) {
  k.box('fieldstone', [u - half, y0, v - half], [u + half, y1, v + half], STONE, 'bt')
  k.sweep('ashlar', rect(u - half, v - half, u + half, v + half), [[0, y1 - 0.5], [0.14, y1 - 0.36], [0.14, y1], [-0.28, y1]], DRESSED)
  k.cap('ember', rect(u - half + 0.28, v - half + 0.28, u + half - 0.28, v + half - 0.28), y1 - 0.06, '#a03c0c')
  if (!k.fine) return
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.box('ashlar', [u + a * (half - 0.1) - 0.16, y1, v + b * (half - 0.1) - 0.16], [u + a * (half - 0.1) + 0.16, y1 + 0.5, v + b * (half - 0.1) + 0.16], DRESSED)
  k.box('ashlar', [u - half - 0.1, y1 + 0.5, v - half - 0.1], [u + half + 0.1, y1 + 0.66, v + half + 0.1], DRESSED, '')
  pillow(k, u - half - 0.08, v - half - 0.08, u + half + 0.08, v + half + 0.08, y1 + 0.66, 0.3)
}

/** The great hall, long and high, with four tall windows to the court. */
function hall(k: Kit) {
  const { west, east, front, back } = HALL
  k.group = 'own hall'
  const [eaves, ridge, middle] = [up(HALL.eaves), up(HALL.ridge), (front + back) / 2]
  const walls = sides(west, front, east, back)
  const long = east - west
  const tall = [0, 1, 2, 3].map((i): Lancet => ({ s: 2.6 + i * 3.9, w: 1.9, y0: up(3), spring: up(3) + 3.4 }))
  pierced(k, walls[0], FOOT, eaves, tall, random, { mullion: true, deep: 0.5 })
  pierced(k, walls[2], FOOT, eaves, [4, 9, 14.6].map((s) => ({ s, w: 1.5, y0: up(3.4), spring: up(3.4) + 2.8 })), random, { deep: 0.5 })
  k.face('fieldstone', walls[1], 0, walls[1].length, FOOT, eaves, 0, STONE)
  const gable = walls[3] // the west gable stands free: two windows, and one over them
  const deep = gable.length
  pierced(k, gable, FOOT, eaves, [3, deep - 3].map((s) => ({ s, w: 1.4, y0: up(3.4), spring: up(3.4) + 2.5 })), random, { deep: 0.5 })
  const at = (s: number) => eaves + (ridge - eaves) * (1 - Math.abs(s / deep * 2 - 1))
  for (const W of [walls[1], gable]) {
    k.tri('fieldstone', W.at(deep, eaves), W.at(0, eaves), W.at(deep / 2, ridge), STONE)
    // a parapet of dressed stone climbs the gable, with snow on it
    for (const [a, b] of [[0, deep / 2], [deep / 2, deep]]) {
      const [p, q] = [[a, at(a)], [b, at(b)]]
      const slab = (y0: number, y1: number, inner: number, outer: number, finish: string, colour: string) => {
        k.quad(finish, W.at(q[0], q[1] + y0, outer), W.at(p[0], p[1] + y0, outer), W.at(p[0], p[1] + y1, outer), W.at(q[0], q[1] + y1, outer), colour)
        k.quad(finish, W.at(p[0], p[1] + y0, inner), W.at(q[0], q[1] + y0, inner), W.at(q[0], q[1] + y1, inner), W.at(p[0], p[1] + y1, inner), colour)
        k.quad(finish, W.at(q[0], q[1] + y1, outer), W.at(p[0], p[1] + y1, outer), W.at(p[0], p[1] + y1, inner), W.at(q[0], q[1] + y1, inner), colour)
      }
      slab(-0.3, 0.75, -0.6, 0.1, 'ashlar', DRESSED)
      slab(0.75, 1.02, -0.56, 0.06, 'snow', SNOW)
    }
    for (const s of [0, deep]) k.block('ashlar', W, s - 0.35, s + 0.35, eaves - 0.9, eaves + 0.9, -0.6, 0.16, DRESSED)
  }
  pierced(k, { ...gable, at: (s, y, out = 0) => gable.at(s, y, out + 0.02) }, up(11), up(14.2), [{ s: deep / 2, w: 1.1, y0: up(11.3), spring: up(11.3) + 1.6 }], random, { deep: 0.3, s0: deep / 2 - 0.9, s1: deep / 2 + 0.9 })
  quoins(k, walls, up(1), eaves - 1)
  // buttresses between the tall windows
  for (const s of [0.55, 4.55, 8.45, 12.35, 16.2]) {
    k.block('fieldstone', walls[0], s - 0.45, s + 0.45, FOOT, up(6.4), 0, 0.85, '#877c70', 'b')
    k.quad('ashlar', walls[0].at(s + 0.5, up(6.4), 0.9), walls[0].at(s - 0.5, up(6.4), 0.9), walls[0].at(s - 0.5, up(7.7), 0), walls[0].at(s + 0.5, up(7.7), 0), DRESSED)
    k.quad('snow', walls[0].at(s + 0.44, up(6.56), 0.9), walls[0].at(s - 0.44, up(6.56), 0.9), walls[0].at(s - 0.4, up(7.6), 0.16), walls[0].at(s + 0.4, up(7.6), 0.16), SNOW)
    cushion(k, walls[0], s - 0.44, s + 0.44, 0.74, 0.92, up(6.4), 0.2)
  }
  k.sweep('ashlar', rect(west, front, east, back), [[0, eaves - 0.45], [0.22, eaves - 0.3], [0.22, eaves - 0.05]], DRESSED)
  const [a, b, e] = [west + 0.5, east - 0.5, 0.45]
  const low = eaves - 0.1
  const slopes: [Point, Point, Point, Point][] = [[[b, low, front - e], [a, low, front - e], [a, ridge, middle], [b, ridge, middle]], [[a, low, back + e], [b, low, back + e], [b, ridge, middle], [a, ridge, middle]]]
  slopes.forEach((each, i) => {
    k.quad('slate', ...each, SLATE, [[0, 0], [long, 0], [long, 9.5], [0, 9.5]])
    laden(k, ...each, { seed: i + 7, bare: 0.64, thick: 0.46 })
    icicles(k, each[0], each[1], 0.34)
  })
  for (const [p, q] of [[front - e, front], [back, back + e]]) k.quad('boards', [a, low - 0.02, p], [b, low - 0.02, p], [b, low - 0.02, q], [a, low - 0.02, q], '#2e241c')
  // snow along the ridge
  surface(k, 'snow', (s, t) => [a + (b - a) * s, ridge - 0.12 + 0.48 * Math.sin(t * Math.PI) * (0.8 + 0.4 * noise(s * 9, 3)), middle - 0.55 + 1.1 * (1 - t)], k.fine ? 18 : 5, k.fine ? 5 : 3, SNOW, (s, t) => [s * long, t])
  chimney(k, -9.6, middle + 0.4, up(14.5), ridge + 3)
  chimney(k, 1.4, middle + 0.4, up(14.5), ridge + 3)
}

/** The walls round the court with their walk, and the gate. */
function curtain(k: Kit) {
  k.group = 'own walls'
  const { high, thick, front } = WALL
  const [y, { left, right, slender }] = [up(high), TOWERS]
  const runs: [Spot, Spot][] = [
    [[right.at[0] + 1.5, front], [GATE.u - GATE.half + 0.2, front]], [[GATE.u + GATE.half - 0.2, front], [left.at[0] - 1.5, front]],
    [[left.at[0] + 1.6, left.at[1] + 1.5], [KEEP.at[0] + KEEP.half + 1, KEEP.at[1] - KEEP.half + 1]], [[slender.at[0] - 0.4, slender.at[1] - 1], [right.at[0] - 1.4, right.at[1] + 1.5]],
    [[HALL.west + 1, HALL.back - 1], [slender.at[0] + 0.8, slender.at[1] + 1.4]],
  ]
  runs.forEach(([a, b], i) => {
    const W = wall(a, b)
    k.face('fieldstone', W, 0, W.length, FOOT - 2, y, 0, STONE)
    k.quad('fieldstone', W.at(0, FOOT, -thick), W.at(W.length, FOOT, -thick), W.at(W.length, y, -thick), W.at(0, y, -thick), '#81766a')
    k.block('ashlar', W, 0, W.length, y - 0.28, y - 0.08, 0, 0.1, DRESSED)
    cushion(k, W, 0, W.length, -thick - 0.04, -0.5, y, 0.34)
    battlements(k, W, y)
    if (i < 2) for (let s = 2.2; s < W.length - 1.5; s += 3.6) slit(k, W, s, up(2.1), 1.3)
  })
}

const arched = (N: number): Spot[] => Array.from({ length: N + 1 }, (_, i): Spot => [-Math.cos(i / N * Math.PI), Math.sin(i / N * Math.PI)])
function gate({ k }: Work, sheets: Flames) {
  const { u, v, half, deep, high, wide, spring } = GATE
  k.group = 'own gate'
  const [r, rise] = [wide / 2, up(spring)]
  const [front, back] = [v - deep / 2, v + deep / 2 + 1]
  const top = up(high)
  const arch = arched(k.fine ? 14 : 8)
  const walls = [wall([u - half, front], [u + half, front]), wall([u + half, back], [u - half, back])]
  walls.forEach((W, n) => {
    const at = ([x, y]: Spot, out = 0, grow = 0): Point => W.at(half + x * (r + grow), rise + y * (r + grow), out)
    for (const [a, b] of [[0, half - r], [half + r, half * 2]]) k.face('fieldstone', W, a, b, FOOT - 2, rise, 0, STONE)
    for (let i = 0; i + 1 < arch.length; i++) {
      const [p, q] = [arch[i], arch[i + 1]]
      k.quad('fieldstone', at(q), at(p), W.at(half + p[0] * r, top, 0), W.at(half + q[0] * r, top, 0), STONE, [[-half - q[0] * r, rise + q[1] * r], [-half - p[0] * r, rise + p[1] * r], [-half - p[0] * r, top], [-half - q[0] * r, top]])
      if (n) continue
      // the stones of the arch, each by itself
      const shade = i % 2 ? DRESSED : '#a6997f'
      k.quad('ashlar', at(q, 0.09), at(p, 0.09), at(p, 0.09, 0.62), at(q, 0.09, 0.62), shade)
      k.quad('ashlar', at(p, 0.09, 0.62), at(p, 0, 0.62), at(q, 0, 0.62), at(q, 0.09, 0.62), DRESSED)
      k.quad('ashlar', at(p, 0), at(p, 0.09), at(q, 0.09), at(q, 0), '#857a6a')
    }
    for (const side of [-1, 1]) k.face('fieldstone', W, side < 0 ? 0 : half + r, side < 0 ? half - r : half * 2, rise, top, 0, STONE)
    if (!n) for (const side of [-1, 1]) for (let y = COURT - 1, i = 0; y < rise; y += 0.6, i++) {
      const w = i % 2 ? 0.62 : 0.84
      k.block('ashlar', W, side < 0 ? half - r - w : half + r, side < 0 ? half - r : half + r + w, y, Math.min(rise, y + 0.57), 0, 0.09, i % 3 ? DRESSED : '#a6997f')
    }
  })
  for (const W of [wall([u + half, front], [u + half, back]), wall([u - half, back], [u - half, front])]) {
    k.face('fieldstone', W, 0, W.length, FOOT - 2, top, 0, STONE)
    battlements(k, W, top, { from: 0.1, to: W.length - 0.1 })
  }
  for (const W of walls) battlements(k, W, top, { from: 0.02, to: half * 2 - 0.02 })
  k.cap('snow', rect(u - half, front, u + half, back), top + 0.25, SNOW)
  // the passage: its sides, its vault and its doors, which stand open inwards
  for (const side of [-1, 1]) {
    const x = u + side * r
    const corners: Point[] = [[x, FOOT, front], [x, FOOT, back], [x, rise, back], [x, rise, front]]
    k.quad('fieldstone', ...(side < 0 ? [corners[1], corners[0], corners[3], corners[2]] : corners) as [Point, Point, Point, Point], '#7b7065')
    const hinge: Spot = [x - side * 0.12, back + 0.05]
    const W = side < 0 ? wall(hinge, [hinge[0] + 0.35, hinge[1] + 1.95]) : wall([hinge[0] - 0.35, hinge[1] + 1.95], hinge)
    k.block('boards', W, 0, W.length, COURT + 0.15, rise + 1.2, -0.14, 0, OAK)
    for (const y of [0.8, 2.6]) k.block('iron', W, 0.1, W.length - 0.1, COURT + y, COURT + y + 0.14, 0, 0.03, IRON)
  }
  for (let i = 0; i + 1 < arch.length; i++) {
    const [[x0, y0], [x1, y1]] = [arch[i], arch[i + 1]]
    const [p, q] = [[u + x0 * r, rise + y0 * r], [u + x1 * r, rise + y1 * r]]
    k.quad('fieldstone', [q[0], q[1], front], [q[0], q[1], back], [p[0], p[1], back], [p[0], p[1], front], '#6f655b')
  }
  // a lit window over the arch, and a portcullis drawn up into it
  slit(k, walls[0], half - 2.6, up(6.6), 1.2)
  slit(k, walls[0], half + 2.6, up(6.6), 1.2)
  if (k.fine) for (let i = -4; i <= 4; i++) k.box('iron', [u + i * 0.42 - 0.045, rise + 1.25 - Math.abs(i) * 0.04, front + 0.5], [u + i * 0.42 + 0.045, rise + 2, front + 0.59], IRON, 't')
  for (const side of [-1, 1]) { // torches in iron baskets
    const [x, z] = [u + side * 2.95, front - 0.55]
    k.box('iron', [x - 0.05, up(2.5), z - 0.05], [x + 0.05, up(2.62), front], IRON, '')
    k.lathe('iron', x, z, [[0.03, up(2.2)], [0.1, up(2.5)], [0.24, up(2.95)]], IRON, 7)
    k.lathe('ember', x, z, [[0.2, up(2.9)], [0.12, up(3.06)], [0, up(3.1)]], '#ff7a22', 7)
    sheets.add(x, up(2.92), z, 0.42, 1.25)
    glows.push([x, up(3.3), z, 1.5])
  }
}

/** Flames, all in one shape: three sheets that cross for each. */
export class Flames {
  private readonly position: number[] = []
  private readonly across: number[] = []
  private many = 0
  add(u: number, y: number, v: number, wide: number, high: number) {
    for (let i = 0; i < 3; i++) {
      const a = i * Math.PI / 3 + this.many
      const own = this.many * 1.7 + i * 0.37
      for (const [s, t] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) {
        this.position.push(u + Math.cos(a) * s * wide, y + t * high, v + Math.sin(a) * s * wide)
        this.across.push(s, t, own)
      }
    }
    this.many++
  }
  raise({ to }: Work) {
    to.add(shapeOf({ position: values(this.position, 3), across: values(this.across, 3) }), { name: 'flames', frame: 'building', finish: 'flame' })
  }
}

/** The court: a fire in an iron bowl, wood stacked against the wall, and a sledge. */
function court({ k }: Work, sheets: Flames) {
  k.group = 'own court'
  const [u, v] = FIRE
  const y = COURT + 0.25
  k.lathe('ashlar', u, v, [[0.75, y - 0.3], [0.6, y + 0.25], [0.35, y + 0.35]], '#8d8274', 12)
  k.lathe('iron', u, v, [[0.3, y + 0.3], [0.95, y + 0.55], [1.2, y + 0.95], [1.12, y + 0.95], [0.9, y + 0.7]], '#2a2422', k.fine ? 32 : 16)
  k.lathe('ember', u, v, [[1.05, y + 0.84], [0.6, y + 1.02], [0, y + 1.1]], '#e0500f', 20)
  for (let i = 0; i < 6; i++) { // logs leaning together
    const a = i / 6 * Math.PI * 2
    beam(k, [u + Math.sin(a) * 0.85, y + 0.85, v + Math.cos(a) * 0.85], [u - Math.sin(a) * 0.12, y + 1.75, v - Math.cos(a) * 0.12], 0.1, i % 2 ? '#3a2214' : '#2a1a12')
  }
  sheets.add(u, y + 0.85, v, 0.95, 2.1)
  sheets.add(u + 0.2, y + 0.9, v - 0.15, 0.62, 2.7)
  // the wood pile under the wall walk
  for (let row = 0; row < 6; row++) for (let i = 0; i < 15 - (row % 2); i++) {
    const [x, h] = [6.2 + i * 0.3 + (row % 2) * 0.15, COURT + 0.3 + row * 0.26]
    if (k.fine || (i + row) % 2) beam(k, [x, h, -9.5], [x, h, -8.4 - random() * 0.1], 0.145, ['#8a6a48', '#73553a', '#9a7a55'][Math.floor(random() * 3)])
  }
  pillow(k, 6, -9.5, 10.7, -8.4, COURT + 1.86, 0.34)
  sledge(k, [-7.2, -3.4], 0.5)
}

/** A round beam between two points. */
export function beam(k: Kit, a: Point, b: Point, r: number, colour: string, finish = 'painted', sides = k.fine ? 7 : 5, end = finish === 'painted' ? '#c9a678' : colour) {
  const way = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
  const long = Math.hypot(...way) || 1
  const [x, y, z] = way.map((each) => each / long)
  const p: Point = Math.abs(y) > 0.9 ? [1, 0, 0] : [z / Math.hypot(x, z), 0, -x / Math.hypot(x, z)]
  const q: Point = [y * p[2] - z * p[1], z * p[0] - x * p[2], x * p[1] - y * p[0]]
  const ring = (at: Point, i: number): [Point, Point] => {
    const t = i / sides * Math.PI * 2
    const n: Point = [0, 1, 2].map((each) => p[each] * Math.cos(t) + q[each] * Math.sin(t)) as unknown as Point
    return [[at[0] + n[0] * r, at[1] + n[1] * r, at[2] + n[2] * r], n]
  }
  for (let i = 0; i < sides; i++) {
    const [[a0, n0], [a1, n1], [b0], [b1]] = [ring(a, i), ring(a, i + 1), ring(b, i), ring(b, i + 1)]
    k.quad(finish, a1, a0, b0, b1, colour, undefined, [n1, n0, n0, n1])
    k.tri(finish, a, a0, a1, end)
    k.tri(finish, b, b1, b0, end)
  }
}

/** A wooden sledge with curled runners. */
function sledge(k: Kit, [u, v]: Spot, turn: number) {
  const at = (x: number, y: number, z: number): Point => [u + x * Math.cos(turn) + z * Math.sin(turn), COURT + 0.28 + y, v - x * Math.sin(turn) + z * Math.cos(turn)]
  for (const side of [-0.36, 0.36]) {
    beam(k, at(side, 0.04, -0.9), at(side, 0.04, 0.8), 0.035, '#7c5230')
    beam(k, at(side, 0.04, 0.8), at(side, 0.4, 1.15), 0.035, '#7c5230')
    for (const z of [-0.6, 0.5]) beam(k, at(side, 0.04, z), at(side, 0.36, z), 0.03, '#7c5230')
    beam(k, at(side, 0.38, -0.9), at(side, 0.4, 1.15), 0.035, '#7c5230')
  }
  for (let i = -3; i <= 3; i++) beam(k, at(i * 0.105, 0.42, -0.95), at(i * 0.105, 0.42, 0.95), 0.042, '#a06c3e')
}

export function castle(work: Work) {
  const { k } = work
  const sheets = new Flames()
  k.trim = { finish: 'ashlar', colour: DRESSED, reveal: '#8c8170' }
  keep(k)
  hall(k)
  k.group = 'own towers'
  tower(k, TOWERS.left, 1, [[5, 140, 3], [9, 115, 3], [12, 100, 4]])
  tower(k, TOWERS.right, 2, [[4.6, 130, 3], [7.6, 155, 2], [10, 120, 4]])
  tower(k, TOWERS.slender, 3, [[8, 180, 1], [12.2, 150, 3], [12.2, 330, 1], [16, 130, 4]])
  curtain(k)
  gate(work, sheets)
  court(work, sheets)
  sheets.raise(work)
}
