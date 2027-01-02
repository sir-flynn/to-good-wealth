import type { Point, Raised, Spot } from '../../kit/building/Faces'
import { Kit } from '../../kit/building/Kit'
import type { Wall } from '../../kit/building/Walls'
import type { Random } from '../../kit/random'
import { smooth } from '../../kit/noise'
import { noise } from './noise'

// What the kit does not have: pointed windows cut through thick walls, snow that lies on roofs, and round bodies drawn from ribs.

export const [STONE, DRESSED, JOINT, OAK, SLATE, SNOW, IRON] = ['#a09a90', '#bfb29c', '#6d645b', '#4a3526', '#5f6067', '#e6ecf6', '#1d1c1e']

const sub = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const cross = (a: Point, b: Point): Point => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = (a: Point): Point => {
  const long = Math.hypot(...a) || 1
  return [a[0] / long, a[1] / long, a[2] / long]
}

/** A surface by two shares, left to right and bottom to top as seen from its outside, lit as the curve it is. */
export function surface(k: Kit, finish: string, at: (s: number, t: number) => Point, across: number, up: number, colour: string | ((s: number, t: number) => string), metres?: (s: number, t: number) => Spot) {
  const e = 1e-3
  const grid = Array.from({ length: up + 1 }, (_, j) => Array.from({ length: across + 1 }, (_, i) => {
    const [s, t] = [i / across, j / up]
    const [s0, s1, t0, t1] = [Math.max(0, s - e), Math.min(1, s + e), Math.max(0, t - e), Math.min(1, t + e)]
    return { p: at(s, t), n: unit(cross(sub(at(s1, t), at(s0, t)), sub(at(s, t1), at(s, t0)))), m: metres?.(s, t) }
  }))
  for (let j = 0; j < up; j++) for (let i = 0; i < across; i++) {
    const four = [grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]]
    k.quad(finish, four[0].p, four[1].p, four[2].p, four[3].p, typeof colour === 'string' ? colour : colour((i + 0.5) / across, (j + 0.5) / up), metres && four.map(({ m }) => m!), four.map(({ n }) => n))
  }
}

const lerp = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]

/**
 * Snow on a flat slope between four corners, bottom left first as seen from outside: thick and round at its eaves, over which it hangs a
 * little, thin towards its ridge, where the wind lays the slates bare here and there. `bare` is 0 for none of that.
 */
export function laden(k: Kit, a: Point, b: Point, c: Point, d: Point, { thick = 0.42, bare = 0.5, over = 0.2, seed = 1, close = 1 } = {}) {
  const n = unit(cross(sub(b, a), sub(d, a)))
  const down = unit(sub(a, d))
  const [wide, high] = [Math.hypot(...sub(b, a)), Math.hypot(...sub(d, a))]
  const at = (s: number, t: number): Point => {
    const p = lerp(lerp(a, b, s), lerp(d, c, s), t)
    const top = Math.hypot(...sub(c, d)) / wide
    const [x, y] = [(s - 0.5) * wide * (1 + (top - 1) * t), t * high]
    const edge = Math.min(1, Math.min(s, 1 - s) * wide / 0.3 + 0.02) * Math.min(1, y / 0.34 + 0.06)
    const open = bare * smooth(0.5, 0.68, noise(x / 1.9 + seed * 9, y / 3.6 + seed) * 0.56 + noise(x / 0.7, y / 1.1 + seed) * 0.16 + t * 0.4)
    const deep = (thick * (0.72 + 0.5 * noise(x / 3.1 + seed * 3, y / 2.2)) * (1 - 0.35 * t) * (1 - open * 1.5) + (open > 0.01 ? -0.05 * open : 0)) * Math.sqrt(edge)
    const hang = over * (0.35 + noise(x / 1.1, seed * 5)) * (1 - smooth(0, 0.9, y)) * Math.sin(Math.min(1, y / 0.5 + 0.35) * Math.PI / 2)
    return [p[0] + n[0] * deep + down[0] * hang, p[1] + n[1] * deep + down[1] * hang, p[2] + n[2] * deep + down[2] * hang]
  }
  const fine = k.fine ? close : 0
  surface(k, 'snow', at, Math.max(3, Math.round(wide / (fine ? 0.62 / fine : 1.9))), Math.max(3, Math.round(high / (fine ? 0.62 / fine : 1.9))), SNOW, (s, t) => [s * wide, t * high])
}

/** A cap of snow on a flat top, its edges rounded. */
export function pillow(k: Kit, u0: number, v0: number, u1: number, v1: number, y: number, high: number, over = 0.05) {
  const line: Spot[] = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]
  const pinch = Math.min(0.22, (u1 - u0) / 3, (v1 - v0) / 3)
  k.sweep('snow', line, k.fine ? [[0, y - 0.03], [over, y + high * 0.3], [over * 0.4, y + high * 0.75], [-pinch, y + high]] : [[over, y - 0.03], [-pinch, y + high]], SNOW)
  k.cap('snow', [[u0 + pinch, v0 + pinch], [u1 - pinch, v0 + pinch], [u1 - pinch, v1 - pinch], [u0 + pinch, v1 - pinch]], y + high, SNOW)
}

/** Warm glass behind a wall: how bright it burns is in its red and how yellow in its green. */
export const fire = (random: Random, least = 0.72) => {
  const two = (value: number) => Math.round(value * 255).toString(16).padStart(2, '0')
  return `#${two(least + random() * (1 - least))}${two(0.25 + random() * 0.75)}00`
}

export interface Lancet { s: number; w: number; y0: number; /** Where its pointed head begins. */ spring: number }
/** The outline of a pointed head over a width of one: two arcs, each about the foot of the other. */
const head = (steps: number): Spot[] => Array.from({ length: steps * 2 + 1 }, (_, i): Spot => {
  const a = Math.min(i, steps * 2 - i) / steps * Math.PI / 3
  return [i > steps ? Math.cos(a) : 1 - Math.cos(a), Math.sin(a)]
})

/** A wall of rubble with pointed windows through it, each in a frame of dressed stone, with leaded panes set deep and a bar or two of stone between them. */
export function pierced(k: Kit, W: Wall, y0: number, y1: number, windows: readonly Lancet[], random: Random, { deep = 0.42, finish = 'fieldstone', colour = STONE, mullion = false, s0 = 0, s1 = W.length } = {}) {
  const rows = new Map<string, Lancet[]>()
  for (const each of windows) {
    const key = `${each.y0} ${each.spring} ${each.w}`
    rows.set(key, [...(rows.get(key) ?? []), each])
  }
  const steps = k.fine ? 5 : 3
  const shape = head(steps)
  const face = (a: number, b: number, low: number, high: number) => { if (b - a > 0.001 && high - low > 0.001) k.face(finish, W, a, b, low, high, 0, colour) }
  let y = y0
  for (const row of [...rows.values()].sort(([a], [b]) => a.y0 - b.y0)) {
    const [{ w, y0: foot, spring }] = row
    const top = spring + w * 0.867
    face(s0, s1, y, foot)
    let s = s0
    for (const { s: middle } of row.sort((a, b) => a.s - b.s)) {
      const [a, b] = [middle - w / 2, middle + w / 2]
      face(s, a, foot, top)
      s = b
      const at = ([x, h]: Spot, out: number, grow = 0): Point => W.at(a + x * w + (x - 0.5) * 2 * grow, spring + h * w + (h > 0 ? grow * 1.1 * h / 0.867 : 0), out)
      const rim: [Spot, Spot][] = shape.slice(1).map((next, i) => [shape[i], next])
      for (const [p, q] of rim) {
        k.quad(finish, at(q, 0), at(p, 0), W.at(a + p[0] * w, top, 0), W.at(a + q[0] * w, top, 0), colour, [[-a - q[0] * w, spring + q[1] * w], [-a - p[0] * w, spring + p[1] * w], [-a - p[0] * w, top], [-a - q[0] * w, top]]) // the wall beside its point
        k.quad('ashlar', at(p, -deep), at(p, 0), at(q, 0), at(q, -deep), '#8c8170')
        k.quad('ashlar', at(q, 0.07), at(p, 0.07), at(p, 0.07, 0.2), at(q, 0.07, 0.2), DRESSED)
        k.quad('ashlar', at(p, 0.07, 0.2), at(p, 0, 0.2), at(q, 0, 0.2), at(q, 0.07, 0.2), DRESSED)
      }
      const glow = fire(random)
      const pane = (from: number, to: number, low: number, high: number) => k.quad('leaded', W.at(to, low, -deep), W.at(from, low, -deep), W.at(from, high, -deep), W.at(to, high, -deep), glow, [[-to, low], [-from, low], [-from, high], [-to, high]])
      pane(a, b, foot, spring)
      for (const [p, q] of rim) k.quad('leaded', W.at(a + q[0] * w, spring, -deep), W.at(a + p[0] * w, spring, -deep), at(p, -deep), at(q, -deep), glow, [[-(a + q[0] * w), spring], [-(a + p[0] * w), spring], [-(a + p[0] * w), spring + p[1] * w], [-(a + q[0] * w), spring + q[1] * w]])
      for (const [x, way] of [[a, 1], [b, -1]] as const) {
        if (way > 0) k.quad('ashlar', W.at(x, foot, -deep), W.at(x, foot, 0), W.at(x, spring, 0), W.at(x, spring, -deep), '#8c8170')
        else k.quad('ashlar', W.at(x, foot, 0), W.at(x, foot, -deep), W.at(x, spring, -deep), W.at(x, spring, 0), '#8c8170')
        k.block('ashlar', W, Math.min(x, x - way * 0.2), Math.max(x, x - way * 0.2), foot, spring, -0.02, 0.07, DRESSED, 'bt')
      }
      k.block('ashlar', W, a - 0.28, b + 0.28, foot - 0.22, foot, -deep, 0.13, DRESSED)
      if (k.fine) k.block('snow', W, a - 0.24, b + 0.24, foot, foot + 0.1, -deep + 0.03, 0.1, SNOW, 'b')
      if (mullion) {
        k.block('ashlar', W, middle - 0.06, middle + 0.06, foot, spring + w * 0.5, -deep, -deep + 0.14, DRESSED, 'bt')
        k.block('ashlar', W, a, b, (foot + spring) / 2 - 0.05, (foot + spring) / 2 + 0.05, -deep, -deep + 0.12, DRESSED)
      }
    }
    face(s, s1, foot, top)
    y = top
  }
  face(s0, s1, y, y1)
}

/** One rib of a round body: where its middle is along, how high, and half its width and height. */
export interface Rib { z: number; y: number; w: number; h: number }
/** A point of a body drawn through ribs, `t` along them and `s` round from under it. */
export function hull(ribs: readonly Rib[], square = 2.5) {
  const value = (t: number, of: keyof Rib) => { // through all of them in one soft line
    const x = t * (ribs.length - 1)
    const i = Math.min(ribs.length - 2, Math.floor(x))
    const f = x - i
    const [p, q, r, s] = [ribs[Math.max(0, i - 1)], ribs[i], ribs[i + 1], ribs[Math.min(ribs.length - 1, i + 2)]].map((rib) => rib[of])
    return q + 0.5 * f * (r - p + f * (2 * p - 5 * q + 4 * r - s + f * (3 * (q - r) + s - p)))
  }
  return (s: number, t: number): Point => {
    const a = s * Math.PI * 2
    const [c, d] = [-Math.sin(a), -Math.cos(a)]
    const r = (Math.abs(c) ** square + Math.abs(d) ** square) ** (-1 / square)
    return [c * r * value(t, 'w'), value(t, 'y') + d * r * value(t, 'h'), value(t, 'z')]
  }
}

/** What some faces make, by finish, for shapes that are set down many times: with walls and mouldings, which the kit's own has not. */
export function shapesOf(draw: (k: Kit) => void): Raised[] {
  const k = new Kit(() => 0.5)
  draw(k)
  return k.raise()
}
