import type { Point } from '../../kit/building/Faces'
import { mix, type Pencil } from './draw'
import { PLUM, WHITE } from './measures'
import { PART } from './hull'

// The jet of the board at its full size: 30.4 m long, its nose towards z, its left side towards x, its wheels on nought.

export const LENGTH = 30.4
const TAIL = 28.4
const [STEEL, GLASS, TYRE, METAL] = ['#c4c7ca', '#12171d', '#1b1b1d', '#6b6f75']
/** Metres behind the nose, half its width, its belly and its crown. */
const STATIONS: readonly (readonly [aft: number, half: number, belly: number, crown: number])[] = [
  [0, 0.02, 2.1, 2.14], [0.25, 0.3, 1.84, 2.4], [0.8, 0.58, 1.62, 2.74], [1.9, 0.9, 1.42, 3.1], [2.9, 1.1, 1.32, 3.62], [4.2, 1.26, 1.26, 3.9],
  [5.6, 1.34, 1.25, 3.95], [7, 1.35, 1.25, 3.95], [19, 1.35, 1.25, 3.95], [21.5, 1.25, 1.42, 3.94], [24, 0.98, 1.9, 3.88], [26.2, 0.62, 2.52, 3.78], [27.6, 0.32, 2.98, 3.66], [TAIL, 0.08, 3.28, 3.5],
]

function shape(aft: number) {
  const i = Math.max(1, STATIONS.findIndex(([d]) => d >= aft))
  const [a, b, before, after] = [STATIONS[i - 1], STATIONS[i], STATIONS[Math.max(0, i - 2)], STATIONS[Math.min(STATIONS.length - 1, i + 1)]]
  const span = b[0] - a[0]
  const t = (aft - a[0]) / span
  return ([1, 2, 3] as const).map((k) => {
    const flat = (b[k] - a[k]) / span
    const into = flat && (i === 1 ? flat : (flat + (a[k] - before[k]) / (a[0] - before[0])) / 2) * span
    const out = flat && (b === after ? flat : (flat + (after[k] - b[k]) / (after[0] - b[0])) / 2) * span
    return a[k] * (2 * t ** 3 - 3 * t * t + 1) + into * (t ** 3 - 2 * t * t + t) + b[k] * (3 * t * t - 2 * t ** 3) + out * (t ** 3 - t * t)
  })
}

/** A spot on the skin: `around` runs from the crown over the left side, a quarter of the way round, to the belly. */
export function skin(aft: number, around: number, proud = 0): Point {
  const [half, belly, crown] = shape(Math.min(TAIL, Math.max(0, aft)))
  return [Math.sin(around) * (half + proud), (belly + crown) / 2 + Math.cos(around) * ((crown - belly) / 2 + proud), LENGTH / 2 - aft]
}

/** What one airframe is drawn with, so that the same lines do for a jet under its cover. */
export interface Coat { body: string; white: string; fin: string; sweep: string; /** Under a cover nothing is seen but its shape. */ covered?: boolean }
export const OWN: Coat = { body: 'hull', white: WHITE, fin: PLUM, sweep: '#a48bb0' }

/** Where nothing is drawn on the paint. */
const PLAIN = (a: number, b: number) => [a * 5, 40 + b * 12] as const
/** How finely: 2 for the one that waits for you, 1 for those further off, 0 for a small screen's far ones. */
type Fine = 0 | 1 | 2

type Rib = readonly [out: number, up: number, aft: number, chord: number, thick: number]
const WING: readonly Rib[] = [[0, 1.62, 9.8, 8.6, 0.12], [1.3, 1.66, 10.8, 7.5, 0.12], [5.2, 1.98, 13.7, 4.9, 0.11], [9.4, 2.3, 16.75, 3.4, 0.105], [13.5, 2.62, 19.75, 1.95, 0.1], [14.35, 2.84, 20.45, 1.6, 0.1], [14.8, 3.35, 21.1, 1.25, 0.09], [15.15, 4.35, 22.2, 0.7, 0.08], [15.17, 4.4, 22.25, 0.65, 0.01]]
const FIN: readonly Rib[] = [[0, 3.5, 20.6, 6.9, 0.11], [0, 4.3, 22, 5.6, 0.1], [0, 5.9, 23.75, 4.55, 0.1], [0, 7.55, 25.5, 3.5, 0.1]]
const TAILPLANE: readonly Rib[] = [[0, 7.62, 25.4, 3.6, 0.09], [2.7, 7.57, 27.1, 2.55, 0.085], [5.5, 7.52, 28.9, 1.45, 0.08], [5.6, 7.52, 29, 1.35, 0.01]]

/** Half the thickness of a wing, as a share of its breadth, so far behind its front edge. */
const swell = (p: number, thick: number) => thick / 0.2 * (0.2969 * Math.sqrt(p) - 0.126 * p - 0.3516 * p ** 2 + 0.2843 * p ** 3 - 0.1036 * p ** 4)

const ribAt = (ribs: readonly Rib[], s: number) => {
  const i = Math.min(ribs.length - 2, Math.floor(s))
  return { a: ribs[i], b: ribs[i + 1], now: ribs[i].map((value, k) => mix(value, ribs[i + 1][k], s - i)) }
}

/** A swept wing through its ribs, or only a `band` of it, as shares of its breadth from the front edge, drawn a little proud of the rest. */
function wing(pen: Pencil, ribs: readonly Rib[], side: number, around: number, finish: string, colour: string, { proud = 0, band }: { proud?: number; band?: (s: number) => readonly [number, number] } = {}) {
  const last = ribs.length - 1
  const at = (s: number, p: number, face: number): Point => {
    const { a, b, now: [out, up, aft, chord, thick] } = ribAt(ribs, s)
    const lean = Math.hypot(b[0] - a[0], b[1] - a[1])
    const lift = (swell(p, thick) * chord + proud) * face
    return [side * (out - (b[1] - a[1]) / lean * lift), up + (b[0] - a[0]) / lean * lift, LENGTH / 2 - aft - p * chord]
  }
  if (band) {
    for (const face of [1, -1]) pen.sheet(finish, last * 2, 3, (a, b) => at(a * last, mix(...band(a), b), face), colour, { flip: side * face > 0 })
    return
  }
  const reach = ribs.map(([out, up]) => Math.max(out, up - ribs[0][1]))
  pen.sheet(finish, last, around, (a, b) => at(a * last, (1 + Math.cos(b * Math.PI * 2)) / 2, Math.sin(b * Math.PI * 2) >= 0 ? 1 : -1), colour, { flip: side > 0, metres: (a, b) => [PART.wing + reach[Math.round(a * last)], (1 + Math.cos(b * Math.PI * 2)) / 2] })
}

function engine(pen: Pencil, side: number, fine: Fine, coat: Coat) {
  const sides = [10, 14, 24][fine]
  const [back, front]: Point[] = [[side * 2.5, 3.35, LENGTH / 2 - 25.9], [side * 2.5, 3.35, LENGTH / 2 - 19]]
  const { body, white, covered } = coat
  pen.turned(body, back, front, [[0.56, 0.05], [0.68, 0.7], [0.78, 1.3], [0.88, 2], [0.94, 2.8], [0.98, 4.3], [0.95, 5.2], [0.92, 5.5]], white, sides)
  pen.turned(covered ? body : 'steel', back, front, [[0.92, 5.5], [0.895, 5.76], [0.85, 5.92], [0.8, 5.93], [0.77, 5.82], [0.755, 5.6]], covered ? white : '#d8dadc', sides)
  pen.turned(body, back, front, covered ? [[0.755, 5.6], [0, 5.7]] : [[0.755, 5.6], [0.74, 5]], covered ? white : '#8f9296', sides)
  if (!covered) {
    pen.turned('iron', back, front, [[0.74, 5], [0.24, 5.02]], '#26292e', sides)
    pen.turned('steel', back, front, [[0.24, 5.02], [0.17, 5.3], [0, 5.5]], '#9a9ea3', 10)
    if (fine === 2) for (let i = 0; i < 22; i++) { // the blades of its fan
      const t = i / 22 * Math.PI * 2
      const at = (r: number, a: number, z: number): Point => [side * 2.5 + Math.cos(a) * r, 3.35 + Math.sin(a) * r, back[2] + z]
      pen.quad('steel', at(0.24, t, 5.1), at(0.72, t + 0.12, 5.1), at(0.72, t + 0.3, 5.04), at(0.24, t + 0.2, 5.04), '#7d838a')
    }
  }
  pen.turned('steel', back, front, [[0, -0.45], [0.3, 0.2], [0.5, 0.25], [0.56, 0.05]], covered ? white : METAL, sides)
  // what it hangs on
  pen.sheet(body, 8, 6, (a, b) => {
    const [t, x] = [a * Math.PI * 2, mix(side * 0.5, side * 1.8, b)]
    return [x, 3.38 + Math.cos(t) * 0.13 * Math.abs(Math.sin(t / 2 + Math.PI / 2) + 0.4), LENGTH / 2 - 22.75 - Math.sin(t) * 1.8]
  }, white, { flip: side < 0, metres: PLAIN })
}

function gear(pen: Pencil, fine: Fine) {
  const sides = fine === 2 ? 18 : 10
  for (const [x, aft, r, high] of [[0, 3.4, 0.36, 1.5], [-2.1, 16.4, 0.52, 1.9], [2.1, 16.4, 0.52, 1.9]] as const) {
    const z = LENGTH / 2 - aft
    pen.bar('steel', [x, r, z], [x, high, z], 0.1, STEEL, 8)
    if (fine === 2) {
      pen.bar('steel', [x, r + 0.25, z + 0.08], [x, high, z + 0.75], 0.05, METAL, 6)
      pen.box('gloss', [x - (x ? 0.5 : 0.28), r + 0.55, z - 0.5], [x - (x ? 0.47 : 0.25), high, z + 0.5], WHITE, '')
      if (!x) pen.box('gloss', [0.25, r + 0.55, z - 0.5], [0.28, high, z + 0.5], WHITE, '')
    }
    for (const side of [-1, 1]) {
      const wide = r * 0.52
      const [a, b]: Point[] = [[x + side * r * 0.62 - wide / 2, r, z], [x + side * r * 0.62 + wide / 2, r, z]]
      pen.turned('lead', a, b, [[r * 0.55, 0], [r * 0.9, 0], [r, wide * 0.25], [r, wide * 0.75], [r * 0.9, wide], [r * 0.55, wide]], TYRE, sides)
      pen.turned('steel', a, b, [[0, 0.03], [r * 0.3, 0.02], [r * 0.56, 0.05]], STEEL, sides)
      pen.turned('steel', a, b, [[r * 0.56, wide - 0.05], [r * 0.3, wide - 0.02], [0, wide - 0.03]], STEEL, sides)
    }
  }
}

/** The large ovals that mark this family of jets: a bright rim, and the cabin behind. */
function oval(pen: Pencil, aft: number, side: number, points: number) {
  const ring = (r0: number, r1: number, p0: number, p1: number) => (a: number, b: number) => {
    const [t, r] = [a * Math.PI * 2, mix(r0, r1, b)]
    return skin(aft + Math.cos(t) * 0.36 * r, side * (1.3 - Math.sin(t) * 0.2 * r), mix(p0, p1, b))
  }
  const about = { flip: side < 0 }
  pen.sheet('steel', points, 1, ring(1.17, 1, 0.012, 0.03), '#b9bdc1', about)
  const seen = Math.round(aft * 2) // what is seen through each is its own
  pen.sheet('cabin', points, 1, ring(1, 0, 0.02, 0.024), '#f0c080', { ...about, metres: (a, b) => [Math.cos(a * Math.PI * 2) * (1 - b) * side + seen * 4, Math.sin(a * Math.PI * 2) * (1 - b)] })
}

export const DOOR = { aft: 4.75, sill: 1.98 }

/** The whole aircraft. The door of the one that waits is open. */
export function jet(pen: Pencil, fine: Fine, coat: Coat = OWN, open = false) {
  const { body, white, fin, sweep, covered } = coat
  const [round, long] = [[12, 24], [18, 34], [32, 60]][fine]
  // stations crowd towards the nose, where the curve is tightest
  pen.sheet(body, round, long, (a, b) => skin(TAIL * b ** 1.5, a * Math.PI * 2), white, { metres: (a, b) => [a * 8.4, PART.body + TAIL * b ** 1.5] })
  const around = [8, 10, 20][fine]
  for (const side of [-1, 1]) {
    wing(pen, WING, side, around, body, white)
    wing(pen, TAILPLANE, side, around, body, white)
    engine(pen, side, fine, coat)
    if (covered) continue
    wing(pen, WING, side, 4, 'steel', '#d3d6d8', { proud: 0.006, band: () => [0, 0.05] })
    wing(pen, TAILPLANE, side, 4, 'steel', '#d3d6d8', { proud: 0.006, band: () => [0, 0.06] })
    pen.soft('steel', [side * 15.1 - 0.05, 4.22, LENGTH / 2 - 22.4], [side * 15.1 + 0.05, 4.34, LENGTH / 2 - 22.1], '#c9cccf', 1, 4)
  }
  wing(pen, FIN, 1, around, body, fin)
  // the bullet where fin and tailplane meet, and the fairing under the roots of the wings
  pen.turned(body, [0, 7.6, LENGTH / 2 - 29.9], [0, 7.6, 0], [[0, 0], [0.12, 0.7], [0.2, 2.2], [0.19, 3.9], [0.1, 4.8], [0, 5.1]], covered ? white : fin, [6, 8, 14][fine])
  pen.sheet(body, fine ? 14 : 8, fine ? 12 : 6, (a, b) => {
    const [t, r] = [Math.PI * (a - 0.5), Math.sin(Math.PI * Math.min(0.999, Math.max(0.001, b))) ** 0.6]
    return [Math.sin(t) * 1.62 * r, 1.78 - Math.cos(t) * 0.72 * r, LENGTH / 2 - 8.4 - b * 12]
  }, white, { flip: true, metres: PLAIN })
  if (covered) return
  gear(pen, fine)
  // a paler band sweeps up the tail, and a thin line runs the length of the side
  wing(pen, FIN, 1, 4, body, sweep, { proud: 0.012, band: (s) => [0.12 + 0.36 * s * s, 0.3 + 0.5 * s * s] })
  /** How far round from the crown the skin is so high above the ground. */
  const level = (aft: number, y: number) => {
    const [, belly, crown] = shape(aft)
    return Math.acos(Math.min(1, Math.max(-1, (y * 2 - belly - crown) / (crown - belly))))
  }
  // the windscreen wraps round in three panes a side above one level edge: where each begins and ends at its top and its foot, and how far round its top lies
  const panes = [{ top: [2.34, 2.86], foot: [1.72, 2.2], from: 0.03, to: 0.66 }, { top: [2.72, 3.2], foot: [2.3, 3.06], from: 0.71, to: 0 }, { top: [3.28, 3.62], foot: [3.16, 3.86], from: 0.8, to: 0 }] as const
  for (const side of [-1, 1]) {
    const about = { flip: side < 0 }
    for (const { top, foot, from, to } of panes) {
      const pane = (grow: number, proud: number) => (a: number, b: number) => {
        const c = mix(-grow * 0.7, 1 + grow * 0.7, a)
        const aft = mix(mix(top[0], top[1], b), mix(foot[0], foot[1], b), c) + (b * 2 - 1) * grow * 0.7
        return skin(aft, side * mix(from, to || level(aft, 2.66 + 0.06 * (aft - 2)), c), proud)
      }
      pen.sheet('iron', 5, 5, pane(0.07, 0.006), '#4a4f55', about)
      pen.sheet('gloss', 5, 5, pane(0, 0.014), GLASS, about)
    }
    for (const [low, high, tone] of [[1.885, 1.945, fin], [1.97, 1.985, '#a48bb0']] as const) pen.sheet(body, 1, fine ? 30 : 14, (a, b) => skin(mix(1.3, 26.6, b), side * mix(low, high, a), 0.008), tone, about)
    for (let i = 0; i < 8; i++) oval(pen, 6.95 + i * 1.5, side, [8, 12, 24][fine])
    if (fine < 2) continue
    // small windows over the wing's emergency way out, the lines of doors and hatches, drains and aerials
    for (const [from, to, low, high] of side < 0 ? [[4.3, 5.2, 0.95, 1.95], [20.8, 22, 1.5, 2.15]] : [[20.6, 22.1, 1.45, 2.2]]) {
      const line = 0.014
      for (const [f, t, l, h] of [[from, to, low, low + line], [from, to, high - line, high], [from, from + line * 1.4, low, high], [to - line * 1.4, to, low, high]]) pen.sheet('iron', 3, 3, (a, b) => skin(mix(f, t, b), side * mix(l, h, a), 0.005), '#9a9c9c', about)
    }
    pen.bar('steel', [side * 0.62, 1.94, LENGTH / 2 - 1.5], [side * 0.86, 1.86, LENGTH / 2 - 1.34], 0.018, METAL, 5) // what feels the air
  }
  if (fine === 2) {
    for (const [aft, high] of [[8.4, 0.32], [15.2, 0.24]]) pen.sheet('gloss', 6, 1, (a, b) => [Math.cos(a * 6.283) * 0.025 * (1 - b * 0.5), 3.94 + b * high, LENGTH / 2 - aft - Math.sin(a * 6.283) * 0.17 * (1 - b * 0.45) - b * 0.12], white, { flip: true })
    pen.soft('glow', [-0.07, 3.92, LENGTH / 2 - 11.9], [0.07, 4.06, LENGTH / 2 - 11.6], '#d8402c', 1, 5)
  }
  if (open) doorway(pen)
}

/** The front door, let down as a flight of steps, each with its lamp, and the light of the cabin in its frame. */
function doorway(pen: Pencil) {
  const { aft, sill } = DOOR
  const z = LENGTH / 2 - aft
  const about = { metres: (a: number, b: number) => [b * 2, a * 2] as const }
  const hole = (grow: number, proud: number) => (a: number, b: number) => skin(mix(aft - 0.46 - grow, aft + 0.46 + grow, b), mix(0.68 - grow, 1.9 + grow * 0.6, a), proud)
  pen.sheet('steel', 10, 2, hole(0.07, 0.01), '#cfd2d4')
  pen.sheet('glow', 10, 2, hole(0, 0.02), (a) => (a < 0.25 ? '#d9b27a' : a < 0.6 ? '#c08f58' : '#8d5d38'), about)
  // within: the side of a pale cupboard, a picture's frame, and the edge of the far window
  pen.sheet('glow', 6, 1, (a, b) => skin(mix(aft + 0.2, aft + 0.46, b), mix(0.72, 1.9, a), 0.026), '#8a5c38')
  pen.sheet('glow', 3, 1, (a, b) => skin(mix(aft - 0.34, aft - 0.02, b), mix(1.0, 1.3, a), 0.026), '#ffe2ae')
  const foot: Point = [3.5, 0.1, z]
  const top: Point = [1.36, sill, z]
  const N = 7
  const on = (t: number, up = 0, aside = 0): Point => [mix(top[0], foot[0], t), mix(top[1], foot[1], t) + up, z + aside]
  for (const side of [-1, 1]) { // the cheeks of the stair, in white as the door's own skin is, and its rails
    pen.quad('gloss', on(0, -0.3, side * 0.46), on(1, -0.1, side * 0.46), on(1, 0.05, side * 0.46), on(0, 0.03, side * 0.46), WHITE)
    pen.bar('steel', on(0.02, 0.86, side * 0.44), on(0.97, 0.86, side * 0.44), 0.022, STEEL, 8)
    for (const t of [0.03, 0.34, 0.66, 0.96]) pen.bar('steel', on(t, 0, side * 0.44), on(t, 0.86, side * 0.44), 0.018, STEEL, 6)
    pen.bar('steel', on(0.03, 0.45, side * 0.44), on(0.96, 0.45, side * 0.44), 0.012, STEEL, 5)
  }
  pen.quad('gloss', on(1, -0.1, 0.46), on(1, -0.1, -0.46), on(0, -0.3, -0.46), on(0, -0.3, 0.46), '#b9b9b6') // the door's own back, underneath
  for (let i = 0; i < N; i++) {
    const [x, y] = on((i + 0.55) / N)
    pen.box('boards', [x - 0.16, y - 0.06, z - 0.43], [x + 0.17, y, z + 0.43], '#6d4f3a', '')
    pen.box('glow', [x + 0.171, y - 0.045, z - 0.38], [x + 0.18, y - 0.012, z + 0.38], '#ffe2ae', '')
  }
}
