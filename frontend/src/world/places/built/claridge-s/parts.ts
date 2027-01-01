import type { Color } from 'three'
import { Faces, type Point, type Spot } from '../../kit/building/Faces'
import { soffit } from '../../kit/building/classical'
import { type Kit, offset, type Profile } from '../../kit/building/Kit'
import { type Opening, type Wall, wall } from '../../kit/building/Walls'
import type { Collector, Placing, Stand } from '../../kit/parts'
import { COLOURS } from './measures'

// The things that the fronts are put together from, and a way to set one thing down many times.

/** Sets a thing of several finishes down many times. */
export function setDown(to: Collector, name: string, draw: (k: Faces) => void, stands: readonly Stand[], about: Partial<Placing> = {}, plain: readonly string[] = ['paint']) {
  if (!stands.length) return
  const k = new Faces(() => 0.5)
  draw(k)
  for (const { finish, shape } of k.raise()) {
    // a colour of its own is for its paint alone: glass, tyres and lamps are alike in all
    const some = stands.map((each) => ({ ...each, ...(!plain.includes(finish) && { colour: undefined as Color | undefined }) }))
    to.crowd(to.shape(`${name} ${finish}`, () => shape), some, { name: `own ${name} ${finish}`, frame: 'building', finish, casts: !/scrolls|lit|spill/.test(finish), receives: true, ...about })
  }
}

/** Where a thing stands on a wall, its front turned the way the wall faces. */
export const onWall = (W: Wall, s: number, y: number, out = 0): Stand => {
  const [u, v] = W.spot(s, out)
  return { at: [u, y, v], turn: Math.atan2(W.facing[0], W.facing[1]) }
}

/** What stands out from a wall on the plan: spots along it and out from it, as walls of their own. */
export const facets = (W: Wall, plan: readonly Spot[]): Wall[] => plan.slice(1).map((b, i) => wall(W.spot(...plan[i]), W.spot(...b)))
export const canted = (s: number, wide: number, out: number, front = 0.62): Spot[] => [[s - wide / 2, 0], [s - wide * front / 2, out], [s + wide * front / 2, out], [s + wide / 2, 0]]
export const bowed = (s: number, wide: number, out: number, steps: number): Spot[] => Array.from({ length: steps + 1 }, (_, i) => {
  const t = (i / steps) * 2 - 1
  return [s + t * wide / 2, out * Math.sqrt(Math.max(0, 1 - t * t * 0.96)) - (Math.abs(t) === 1 ? out * 0.2 : 0)]
})

export const casement = (s: number, w: number, y0: number, y1: number, more: Partial<Opening> = {}): Opening => ({ s, w, y0, y1, nx: 2, ny: 4, recess: 0.2, ...more })
/** Two tall casements side by side. */
export const pair = (s: number, y: number, { w = 0.86, gap = 0.16, low = 0.5, high = 2.85, ...more }: { w?: number; gap?: number; low?: number; high?: number } & Partial<Opening> = {}): Opening[] =>
  [-1, 1].map((side) => casement(s + side * (w + gap) / 2, w, y + low, y + high, more))

/** A low arch of rubbed brick over a window, its stones set like a fan. */
export function fan(k: Kit, W: Wall, s: number, w: number, y: number, { rise = 0.14, high = 0.34, out = 0.03, colour = COLOURS.rubbed, finish = 'rubbed' } = {}) {
  const N = k.fine ? 6 : 2
  const at = (t: number, up: number): Point => W.at(s + t * (w / 2 + up * 0.28), y + rise * (1 - t * t) + up, out)
  for (let i = 0; i < N; i++) {
    const [a, b] = [i / N * 2 - 1, (i + 1) / N * 2 - 1]
    k.quad(finish, at(b, -rise), at(a, -rise), at(a, high), at(b, high), colour)
  }
  if (k.fine) k.block(finish, W, s - 0.1, s + 0.1, y - 0.02, y + high + rise + 0.06, out, out + 0.05, colour)
}

/** A frame of rubbed brick that stands a little out from the wall, round a window or a pair. */
export function frame(k: Kit, W: Wall, s: number, w: number, y0: number, y1: number, { wide = 0.16, out = 0.05, colour = COLOURS.rubbed, finish = 'rubbed' } = {}) {
  for (const side of [-1, 1]) k.block(finish, W, s + side * (w / 2 + wide / 2) - wide / 2, s + side * (w / 2 + wide / 2) + wide / 2, y0, y1, 0, out, colour, 'b')
}

/** A band of moulded brick along a wall. */
export const band = (k: Kit, line: readonly Spot[], y: number, { high = 0.34, out = 0.15, colour = COLOURS.band, finish = 'brick', closed = false } = {}) =>
  k.sweep(finish, line, [[0, y - high * 0.6], [out * 0.55, y - high * 0.45], [out * 0.6, y - high * 0.1], [out, y], [out, y + high * 0.3], [0, y + high * 0.42]] satisfies Profile, colour, closed)

/** Whether something stands so near to where somebody arrives, or looks along the front, that its iron is made bar by bar on the best machines. */
export const isClose = (u: number, v: number) => Math.hypot(u + 45, v + 33) < 38

/** A spot line in front of a wall, for bands and parapets. */
export const lineOf = (W: Wall, s0 = 0, s1 = W.length, out = 0): Spot[] => [W.spot(s0, out), W.spot(s1, out)]

/** An iron balcony that swells outwards, on a moulded slab with two brackets under it. It is `wide` along the wall, which is behind it where v is nought. */
export function balcony(k: Faces, plan: readonly Spot[], out: number, { bands = 3, brackets = true, wrought = false } = {}) {
  // the plan runs from u high to u low, so that outside is before the wall
  const n = plan.length
  const line = plan.map((_, i): Spot => {
    const [a, b] = [plan[Math.max(0, i - 1)], plan[Math.min(n - 1, i + 1)]]
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    return [(b[1] - a[1]) / long, -(b[0] - a[0]) / long]
  })
  const at = (i: number, by: number, y: number): Point => [plan[i][0] + line[i][0] * by, y, plan[i][1] + line[i][1] * by]
  const sweep = (finish: string, profile: readonly (readonly [number, number])[], colour: string, metres?: (run: number, j: number) => Spot) => {
    let run = 0
    for (let i = 0; i + 1 < n; i++) {
      const long = Math.hypot(plan[i + 1][0] - plan[i][0], plan[i + 1][1] - plan[i][1])
      for (let j = 0; j + 1 < profile.length; j++) {
        const [[o0, y0], [o1, y1]] = [profile[j], profile[j + 1]]
        k.quad(finish, at(i + 1, o0, y0), at(i, o0, y0), at(i, o1, y1), at(i + 1, o1, y1), colour, metres && [metres(run + long, j), metres(run, j), metres(run, j + 1), metres(run + long, j + 1)])
      }
      run += long
    }
  }
  sweep('painted', bands > 1 ? [[-0.16, -0.3], [-0.04, -0.2], [0.02, -0.12], [0.06, -0.02], [0.06, 0.02], [-0.02, 0.03]] : [[-0.1, -0.28], [0.06, 0], [-0.02, 0.03]], '#b59c86')
  k.cap('painted', plan, 0.03, '#8d8278')
  soffit(k, 'painted', plan, -0.29, '#87604f')
  const belly = (t: number) => -0.02 + (bands > 1 ? 0.17 * Math.sin(Math.min(1, t * 1.25) * Math.PI) ** 1.3 : 0.04)
  if (wrought) ironwork(k, plan, (i, by, y) => at(i, by, y), belly)
  else sweep('scrolls', Array.from({ length: bands + 1 }, (_, j) => [belly(j / bands), 0.03 + j / bands] as const), COLOURS.iron, (run, j) => [run, j / bands])
  if (brackets) for (const side of [-1, 1]) {
    const u = side * Math.abs(plan[0][0]) * 0.62
    for (const [y0, y1, d] of [[-0.55, -0.3, out * 0.72], [-0.8, -0.55, out * 0.42], [-1, -0.8, out * 0.2]] as const) k.box('painted', [u - 0.11, y0, 0], [u + 0.11, y1, d], '#a06c58', '')
  }
}
/** What the finish `scrolls` draws on a face, as true bars: square uprights, four flat rails, a row of rings under the top one and two pairs of scrolls in every panel. */
function ironwork(k: Faces, plan: readonly Spot[], at: (i: number, by: number, y: number) => Point, belly: (t: number) => number) {
  const runs = plan.slice(1).reduce<number[]>((all, b, i) => [...all, all[i] + Math.hypot(b[0] - plan[i][0], b[1] - plan[i][1])], [0])
  const L = runs[runs.length - 1]
  /** A place on the curved face, so far along it and up it, and `by` in front of it. */
  const on = (run: number, y: number, by = 0): Point => {
    const i = Math.min(runs.length - 2, Math.max(0, runs.findIndex((each) => each > run) - 1 + (run >= L ? runs.length : 0)))
    const t = (run - runs[i]) / (runs[i + 1] - runs[i])
    const [a, b] = [at(i, belly(y) + by, 0.03 + y), at(i + 1, belly(y) + by, 0.03 + y)]
    return [a[0] + (b[0] - a[0]) * t, a[1], a[2] + (b[2] - a[2]) * t]
  }
  const INK = COLOURS.iron
  const upright = (run: number, y0: number, y1: number, r: number) => {
    const ys = [y0, (y0 + y1) / 2, y1]
    for (const i of [0, 1]) for (const [a, b] of [[[-r, r], [r, r]], [[r, r], [r, -r]], [[r, -r], [-r, -r]], [[-r, -r], [-r, r]]]) k.quad('iron', on(run + b[0], ys[i], b[1]), on(run + a[0], ys[i], a[1]), on(run + a[0], ys[i + 1], a[1]), on(run + b[0], ys[i + 1], b[1]), INK)
  }
  for (const [y, h, r] of [[0.97, 0.025, 0.035], [0.8, 0.011, 0.014], [0.045, 0.02, 0.022], [0.2, 0.009, 0.012]]) for (let i = 0; i + 1 < runs.length; i++) {
    const [a, b] = [runs[i], runs[i + 1]]
    for (const [[y0, o0], [y1, o1]] of [[[y - h, r], [y + h, r]], [[y + h, r], [y + h, -r]], [[y + h, -r], [y - h, -r]], [[y - h, -r], [y - h, r]]]) k.quad('iron', on(b, y0, o0), on(a, y0, o0), on(a, y1, o1), on(b, y1, o1), INK)
  }
  /** A flat bar along a line of spots on that face, seen from before and from behind. */
  const bar = (line: readonly Spot[], w: number) => {
    const sides = [offset(line, w, false), offset(line, -w, false)]
    const p = (side: number, i: number, out: number) => on(Math.min(L, Math.max(0, sides[side][i][0])), sides[side][i][1], out)
    for (let i = 0; i + 1 < line.length; i++) {
      k.quad('iron', p(0, i, 0.008), p(0, i + 1, 0.008), p(1, i + 1, 0.008), p(1, i, 0.008), INK)
      k.quad('iron', p(1, i, -0.008), p(1, i + 1, -0.008), p(0, i + 1, -0.008), p(0, i, -0.008), INK)
    }
  }
  const spiral = (u: number, y: number, r: number, turns: number, steps: number, side: number, up: number) => Array.from({ length: steps + 1 }, (_, i): Spot => {
    const [by, a] = [r * (1 - 0.8 * i / steps), i / steps * turns * Math.PI * 2]
    return [u - side * Math.cos(a) * by, y + up * Math.sin(a) * by]
  })
  const ring = (run: number, y: number, r: number, steps: number): Spot[] => Array.from({ length: steps + 1 }, (_, i) => [run + Math.cos(i / steps * Math.PI * 2) * r, y + Math.sin(i / steps * Math.PI * 2) * r])
  const n = Math.round(L / 0.6)
  for (let i = 0; i < n; i++) {
    const middle = (i + 0.5) * L / n
    for (const side of [-1, 1]) {
      upright(middle + side * 0.24, 0.05, 0.8, 0.0085)
      // two long scrolls stand back to back, rolled up above and below
      bar([...spiral(middle + side * 0.11, 0.64, 0.096, 1.5, 13, side, 1).reverse(), ...spiral(middle + side * 0.095, 0.33, 0.08, 1.4, 11, side, -1)], 0.011)
    }
    upright(middle, 0.05, 0.2, 0.0085)
    for (const d of [-1.5, -0.5, 0.5, 1.5]) bar(ring(middle + d * L / n / 4, 0.885, 0.055, 8), 0.009)
  }
}

/** The plan of a balcony in front of a flat wall or round a bay. */
export const bow = (wide: number, out: number, steps: number): Spot[] => bowed(0, wide, out, steps).map(([u, v]): Spot => [-u, Math.max(0, v)])
