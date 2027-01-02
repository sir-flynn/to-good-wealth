import type { Point } from '../../kit/building/Faces'
import { CARVED, PALE, SHADE } from './measures'
import { clamp, noise, rough, smooth } from '../../kit/noise'
import { between, type Sheets, type Tone, tone } from './sheets'

// What the chisel made and two thousand years of wind took the edge off: columns, capitals, and figures that are all but shapeless now.

/** How finely a level carves: 0 at Low, 1 on a phone, 2 at Medium, 3 above it. */
export type Fine = 0 | 1 | 2 | 3

/** A shaft swells a little and is banded with the grey of water near its foot. */
const shaft = (foot: number, from: string, to: string) => (_: number, __: number, [, y]: Point): Tone => between(tone(from), tone(to), smooth(foot, foot + 7, y))

/** One leaf of a capital: it stands up against the bell, and its tip turns over. Worn soft. */
function leaf(sheets: Sheets, [u, y, v]: Point, turn: number, inner: number, high: number, wide: number, lean: number, fine: Fine) {
  const [rows, columns] = fine > 1 ? [6, 5] : fine ? [4, 3] : [3, 3]
  const [s, c] = [Math.sin(turn), Math.cos(turn)]
  sheets.net('carved', rows, columns, (i, j) => {
    const [t, side] = [i / (rows - 1), j / (columns - 1) * 2 - 1]
    const width = wide * (0.72 + 0.5 * Math.sin(t * 2.4)) * (t > 0.99 ? 0.45 : 1)
    const out = inner + lean * t ** 2.6 + (1 - side * side) * wide * 0.28 - 0.02
    const up = high * (t < 0.84 ? t * 1.12 : 0.94 - (t - 0.84) * 0.75)
    return [u + s * out + c * side * width, y + up, v + c * out - s * side * width]
  }, (i, j) => tone(CARVED, (0.62 + 0.5 * i / (rows - 1)) * (j === 0 || j === columns - 1 ? 0.8 : 1.04)))
}

/** A Corinthian capital from the neck of its column to the slab on top: two rows of leaves and a curl under each corner. */
export function capital(sheets: Sheets, u: number, v: number, y: number, neck: number, high: number, fine: Fine, [from, to] = [0, Math.PI * 2]) {
  const crown = neck * 1.62
  sheets.turned('carved', u, v, [[neck, y], [neck * 1.12, y + high * 0.03], [neck * 1.12, y + high * 0.07], [neck * 0.98, y + high * 0.1], [neck * 1.05, y + high * 0.5], [neck * 1.36, y + high * 0.86]], tone(SHADE), fine ? 14 : 8, from, to)
  const seen = (turn: number) => turn >= from - 0.3 && turn <= to + 0.01
  const count = fine ? 8 : 6
  for (const [row, tall, lean] of [[0, 0.44, 0.42], [1, 0.74, 0.5]] as const) for (let i = 0; i < count; i++) {
    const turn = (i + row * 0.5) / count * Math.PI * 2 - (from < 0 ? Math.PI : 0)
    if (seen(turn)) leaf(sheets, [u, y + high * 0.08, v], turn, neck * (1.02 + row * 0.03), high * tall, neck * 0.34, neck * lean, fine)
  }
  // the curls that carry the corners of the slab
  for (let i = 0; i < 4; i++) {
    const turn = Math.PI / 4 + i * Math.PI / 2 - (from < 0 ? Math.PI : 0)
    if (!seen(turn)) continue
    const [s, c] = [Math.sin(turn), Math.cos(turn)]
    const at = (out: number, up: number): Point => [u + s * out, y + up, v + c * out]
    sheets.limb('carved', fine > 1 ? [at(neck * 1.1, high * 0.52), at(neck * 1.4, high * 0.74), at(neck * 1.68, high * 0.83), at(neck * 1.78, high * 0.74), at(neck * 1.62, high * 0.68)] : [at(neck * 1.1, high * 0.52), at(neck * 1.45, high * 0.76), at(neck * 1.72, high * 0.78)], [neck * 0.1, neck * 0.15, neck * 0.17, neck * 0.15, neck * 0.1], tone(CARVED), fine > 1 ? 6 : 4)
  }
  // the slab, hollowed on each side
  const sides = fine > 1 ? 6 : 2
  const ring: [number, number][] = []
  for (let n = 0; n < 4; n++) for (let i = 0; i < sides; i++) {
    const t = i / sides * 2 - 1
    const [a, b] = [t * crown * 1.08, crown * (1.08 - 0.13 * (1 - t * t))]
    const turn = n * Math.PI / 2
    ring.push([u + a * Math.cos(turn) + b * Math.sin(turn), v - a * Math.sin(turn) + b * Math.cos(turn)])
  }
  for (const [y0, y1, out0, out1] of [[0.86, 0.9, 0.9, 1], [0.9, 1, 1, 1.03]]) sheets.net('carved', 2, ring.length, (i, j) => [u + (ring[j][0] - u) * (i ? out1 : out0), y + high * (i ? y1 : y0), v + (ring[j][1] - v) * (i ? out1 : out0)], tone(PALE), { loop: true })
  sheets.net('carved', 2, ring.length, (i, j) => [i ? ring[j][0] * 0.9 + u * 0.1 : u, y + high * 0.86, i ? ring[j][1] * 0.9 + v * 0.1 : v], tone(SHADE), { loop: true })
}

/** A smooth column with its base of two rings and a slab, and its capital, from `foot` to `top`. */
export function column(sheets: Sheets, u: number, v: number, foot: number, top: number, radius: number, neck: number, fine: Fine, { base = 0.6, head = 1.5, from = 0, to = Math.PI * 2, low = '#a96e5d' } = {}) {
  const r = radius
  const sides = [10, 14, 22, 28][fine]
  const y = (share: number) => foot + base * share
  const slab = r * 1.34
  sheets.net('carved', 2, 4, (i, j) => [u + (j === 1 || j === 2 ? 1 : -1) * slab, i ? y(0.28) : foot - 0.05, v + (j < 2 ? 1 : -1) * slab], tone(low), { loop: true })
  sheets.net('carved', 2, 2, (i, j) => [u + (j ? 1 : -1) * slab, y(0.28), v + (i ? -1 : 1) * slab], tone(low))
  sheets.turned('carved', u, v, [[r * 1.26, y(0.28)], [r * 1.33, y(0.36)], [r * 1.33, y(0.48)], [r * 1.24, y(0.56)], [r * 1.1, y(0.62)], [r * 1.1, y(0.7)], [r * 1.18, y(0.78)], [r * 1.17, y(0.88)], [r * 1.06, y(0.95)], [r, y(1.1)]], tone(low, 1.05), sides, from, to)
  const long = top - head - y(1.1)
  const steps = fine > 1 ? 7 : 3
  const profile = Array.from({ length: steps + 1 }, (_, i): [number, number] => {
    const t = i / steps
    return [r + (neck - r) * t ** 1.6, y(1.1) + long * t]
  })
  sheets.turned('carved', u, v, profile, shaft(foot, low, CARVED), sides, from, to)
  capital(sheets, u, v, top - head, neck, head, fine, [from, to])
}

/** A lump of a figure on its panel: where it lies, its half sizes, its turn, and how far it stands out. */
export type Lump = readonly [x: number, y: number, rx: number, ry: number, turn: number, out: number]

/** A figure in relief on an upright face that looks towards v: lumps that run into one another, then worn. */
export function relief(sheets: Sheets, [u, y, v]: Point, wide: number, high: number, lumps: readonly Lump[], grain: number, { flip = false, wear = 0.1, colour = CARVED, seed = 0 } = {}) {
  const [columns, rows] = [Math.max(4, Math.round(wide / grain)) + 1, Math.max(4, Math.round(high / grain)) + 1]
  const depth = (x: number, h: number) => {
    let sum = 0
    for (const [cx, cy, rx, ry, turn, out] of lumps) {
      const [dx, dy] = [(flip ? -x : x) - cx, h - cy]
      const [a, b] = [(dx * Math.cos(turn) + dy * Math.sin(turn)) / rx, (dy * Math.cos(turn) - dx * Math.sin(turn)) / ry]
      const d = 1 - a * a - b * b
      if (d > 0) sum += (out * Math.sqrt(d)) ** 4
    }
    const edge = smooth(0, grain * 2, Math.min(wide / 2 - Math.abs(x), h, high - h))
    return sum > 0 ? (sum ** 0.25 * (1 + rough(x * 1.4 + seed * 9, h * 1.4, seed, 3) * wear * 7) + 0.05) * edge - 0.05 : -0.05 // what is no part of it lies under the wall
  }
  const net = Array.from({ length: rows }, (_, i) => Array.from({ length: columns }, (_, j) => depth((j / (columns - 1) - 0.5) * wide, i / (rows - 1) * high)))
  sheets.net('carved', rows, columns, (i, j) => [u + (j / (columns - 1) - 0.5) * wide, y + i / (rows - 1) * high, v + net[i][j]], (i, j) => {
    let round = 0
    for (const [a, b] of [[i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1], [i - 2, j], [i + 2, j], [i, j - 2], [i, j + 2]]) round += (net[clamp(a, 0, rows - 1)][clamp(b, 0, columns - 1)]) - net[i][j]
    return tone(colour, clamp(1.02 - round / 8 * 4.5, 0.5, 1.22))
  }, { skip: (i, j) => Math.max(net[i][j], net[i][j + 1], net[i + 1][j], net[i + 1][j + 1]) < -0.04 })
}

/** A standing figure, about a metre wide at the hem for four high, in a long dress. */
export const WOMAN: readonly Lump[] = [
  [0, 0.9, 0.62, 1.25, 0, 0.62], [0.05, 1.9, 0.5, 0.9, 0.06, 0.66], [0, 2.75, 0.5, 0.66, 0, 0.62], [0.02, 3.68, 0.25, 0.34, 0, 0.56], [0, 3.28, 0.16, 0.26, 0, 0.5],
  [-0.52, 2.62, 0.15, 0.62, -0.25, 0.46], [0.56, 2.5, 0.15, 0.55, 0.42, 0.46], [0.62, 2.0, 0.34, 0.16, 0.5, 0.5], [0.72, 2.9, 0.22, 0.62, 0.12, 0.36], [-0.24, 0.9, 0.12, 1.2, 0.05, 0.7], [0.3, 0.95, 0.12, 1.15, -0.05, 0.7],
]
/** One who dances or fights, with wings or a shield behind the shoulders. */
export const WINGED: readonly Lump[] = [
  [0, 0.95, 0.55, 1.1, 0.12, 0.4], [0.06, 2.05, 0.42, 0.85, -0.1, 0.44], [0.02, 2.8, 0.4, 0.5, 0, 0.42], [0.04, 3.52, 0.22, 0.3, 0, 0.4], [-0.62, 2.7, 0.3, 1.0, 0.34, 0.24], [0.68, 2.72, 0.3, 1.0, -0.34, 0.24],
  [0.5, 3.1, 0.13, 0.55, -0.7, 0.36], [-0.44, 2.3, 0.13, 0.55, -0.5, 0.36], [-0.34, 0.5, 0.18, 0.7, -0.4, 0.36],
]
/** A man who leads a horse, worn to a shadow of both. */
export const RIDER: readonly Lump[] = [
  [0.25, 1.62, 0.98, 0.52, 0.08, 0.42], [0.98, 2.15, 0.28, 0.72, -0.5, 0.4], [1.12, 2.72, 0.36, 0.2, -0.55, 0.38], [-0.42, 0.72, 0.17, 0.78, 0.12, 0.3], [-0.02, 0.66, 0.15, 0.72, -0.16, 0.28], [0.75, 0.66, 0.16, 0.78, 0.2, 0.3], [1.0, 0.92, 0.14, 0.6, -0.6, 0.26],
  [-0.52, 1.5, 0.36, 1.05, 0.06, 0.52], [-0.48, 2.35, 0.34, 0.5, 0, 0.5], [-0.46, 2.98, 0.2, 0.27, 0, 0.44], [-0.02, 2.3, 0.44, 0.13, 0.25, 0.44], [-0.72, 0.7, 0.16, 0.75, 0, 0.4], [-0.36, 0.7, 0.16, 0.75, 0.08, 0.4],
]
/** Two griffins about a vase, as they go on and on along the frieze. */
export const GRIFFINS: readonly Lump[] = [
  [0, 0.5, 0.17, 0.3, 0, 0.2], [0, 0.88, 0.2, 0.09, 0, 0.18], [0, 0.17, 0.15, 0.08, 0, 0.16], ...[-1, 1].flatMap((side): Lump[] => [
    [side * 0.82, 0.46, 0.42, 0.18, side * -0.12, 0.17], [side * 0.45, 0.74, 0.14, 0.22, side * 0.3, 0.17], [side * 0.95, 0.82, 0.3, 0.14, side * 0.7, 0.13], [side * 0.5, 0.2, 0.07, 0.2, 0, 0.13], [side * 1.15, 0.2, 0.08, 0.2, 0, 0.13], [side * 1.42, 0.55, 0.07, 0.28, side * -0.4, 0.11],
  ]),
]

/** An eagle with half spread wings on the end of a gable, worn to a lump. */
export function eagle(sheets: Sheets, [u, y, v]: Point, fine: Fine) {
  const sides = fine > 1 ? 9 : 6
  const now = (_: number, __: number, [, h]: Point) => tone(CARVED, 0.8 + 0.25 * clamp((h - y) / 1.6))
  sheets.lump('carved', [u, y + 0.2, v], [0.55, 0.28, 0.45], now, sides)
  sheets.lump('carved', [u, y + 0.85, v], [0.36, 0.66, 0.36], now, sides)
  sheets.lump('carved', [u, y + 1.5, v + 0.08], [0.19, 0.24, 0.24], now, sides)
  for (const side of [-1, 1]) sheets.lump('carved', [u + side * 0.48, y + 0.82, v - 0.06], [0.24, 0.62, 0.17], now, sides, side * 0.5)
}

/** A line of worn upright leaves along the edge of a cornice, each a small tongue, round a ring or along a front. */
export function tongues(sheets: Sheets, spots: readonly (readonly [Point, number])[], wide: number, high: number) {
  for (const [[u, y, v], turn] of spots) {
    const [s, c] = [Math.sin(turn), Math.cos(turn)]
    const worn = 0.75 + noise(u * 3, y, v * 3) * 0.4
    sheets.net('carved', 3, 3, (i, j) => {
      const [a, t] = [(j - 1) * wide / 2 * [1, 0.85, 0.25][i], i / 2]
      const out = (j === 1 ? 0.08 : 0) + 0.1 * t * t
      return [u + c * a + s * out, y + high * worn * t, v - s * a + c * out]
    }, (i) => tone(CARVED, 0.8 + i * 0.14))
  }
}
