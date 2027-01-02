import type { Point } from '../../kit/building/Faces'
import { smooth } from '../../kit/noise'
import { type Clay, KIND, rough } from './clay'

// What is on the table behind the seats: linen that hangs in folds, six pies in their dishes, tea, and whatever one eats them with.

type Spot2 = readonly [u: number, v: number]
/** Something turned on a wheel about a spot: its outline from the foot outside up and over to the middle, as radius and height. `crimp` presses waves into its edge. */
function turned(clay: Clay, [u, y, v]: Point, outline: readonly (readonly [number, number])[], n: number, hex: string, kind: number, crimp: readonly [waves: number, deep: number] = [0, 0], shade: (row: number) => number = () => 1) {
  clay.cloth(outline.map(([r, h]) => Array.from({ length: n + 1 }, (_, j): Point => {
    const t = j / n * Math.PI * 2
    const by = r * (1 + crimp[1] * Math.cos(t * crimp[0]))
    return [u + Math.sin(t) * by, y + h, v + Math.cos(t) * by]
  })), hex, kind, (i, j) => [u + outline[i][0] * Math.sin(j / n * 6.283), outline[i][1], v + outline[i][0] * Math.cos(j / n * 6.283)], { shade })
}

/** A round wire or handle along a few points. */
function wire(clay: Clay, line: readonly Point[], r: number, hex: string, kind: number, n = 5) {
  clay.cloth(line.map((at, i) => {
    const [p, q] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]]
    const way = [q[0] - p[0], q[1] - p[1], q[2] - p[2]]
    const l = Math.hypot(...way)
    const [a, b, c] = way.map((each) => each / l)
    const side: Point = Math.abs(b) > 0.9 ? [1, 0, 0] : [c / Math.hypot(a, c), 0, -a / Math.hypot(a, c)]
    const up: Point = [b * side[2] - c * side[1], c * side[0] - a * side[2], a * side[1] - b * side[0]]
    return Array.from({ length: n + 1 }, (_, j): Point => { const t = -j / n * Math.PI * 2; return [0, 1, 2].map((m) => at[m] + (side[m] * Math.cos(t) + up[m] * Math.sin(t)) * r) as unknown as Point })
  }), hex, kind, () => [0, 0, 0])
}

const [CHINA, RIM, CRUST, GOLD, DISH, STEEL, LINEN] = ['#c3c6c9', '#4a2360', '#a5672a', '#b87a32', '#6b3520', '#6d6b66', '#8a8271']

/** One pie in its dish on a plate with a coloured rim; `fine` is how many corners it has round it. */
function pie(clay: Clay, [u, v]: Spot2, y: number, n: number) {
  turned(clay, [u, y, v], [[0.1, 0.001], [0.105, 0.006], [0.138, 0.02], [0.168, 0.024]], n, CHINA, KIND.gloss)
  turned(clay, [u, y, v], [[0.168, 0.024], [0.173, 0.026], [0.168, 0.0275], [0.158, 0.027]], n, RIM, KIND.gloss)
  turned(clay, [u, y, v], [[0.158, 0.027], [0.136, 0.0235], [0.11, 0.012], [0.08, 0.011]], n, CHINA, KIND.gloss, [0, 0], (i) => [1, 1, 0.75, 0.45][i])
  turned(clay, [u, y, v], [[0.088, 0.012], [0.096, 0.02], [0.116, 0.072], [0.121, 0.076]], n, DISH, KIND.gloss, [0, 0], (i) => 0.5 + i * 0.16)
  const edge = n > 9 ? n * 2 : n
  turned(clay, [u, y, v], [[0.113, 0.07], [0.127, 0.073], [0.131, 0.081], [0.122, 0.089]], edge, CRUST, KIND.plain, [22, 0.035], (i) => [0.5, 0.8, 1, 0.9][i])
  turned(clay, [u, y, v], [[0.122, 0.089], [0.11, 0.0885], [0.09, 0.1], [0.05, 0.112], [0.002, 0.116]], edge, GOLD, KIND.plain, [22, 0.02], (i) => [0.72, 0.8, 1.05, 1.15, 1.05][i])
  // three leaves of pastry about the cut that lets out the steam
  for (const t of [0.4, 2.5, 4.6]) {
    const at = (a: number, r: number, h: number): Point => [u + Math.sin(t + a) * r, y + h, v + Math.cos(t + a) * r]
    clay.cloth([[at(0, 0.082, 0.107), at(0.34, 0.052, 0.117)], [at(-0.34, 0.052, 0.117), at(0, 0.016, 0.121)]], '#8c4f1c', KIND.plain, () => [0, 0, 0])
  }
}

function fork(clay: Clay, [u, v]: Spot2, y: number, turn: number) {
  const [c, s] = [Math.cos(turn), Math.sin(turn)]
  const at = (a: number, b: number, h: number): Point => [u + a * c + b * s, y + h, v + b * c - a * s]
  const strip = (line: readonly (readonly [b: number, half: number, h: number])[], a = 0) => clay.cloth(line.map(([b, half, h]) => [at(a - half, -b, h), at(a + half, -b, h)]), STEEL, KIND.gloss, () => [0, 0, 0])
  strip([[-0.1, 0.009, 0.004], [-0.06, 0.007, 0.005], [0, 0.0035, 0.01], [0.03, 0.004, 0.008], [0.045, 0.012, 0.005], [0.06, 0.0125, 0.005]])
  for (const a of [-0.0105, -0.0035, 0.0035, 0.0105]) strip([[0.058, 0.002, 0.005], [0.1, 0.0012, 0.01]], a)
}

/** A napkin in our colours, folded to a triangle, with the edge of each fold to be seen. */
function napkin(clay: Clay, [u, v]: Spot2, y: number, turn: number, layers: number) {
  const [c, s] = [Math.cos(turn), Math.sin(turn)]
  for (let i = 0; i < layers; i++) {
    const r = 0.115 - i * 0.012
    const at = (a: number, b: number): Point => [u + a * c + b * s, y + 0.004 + i * 0.0045 + 0.004 * smooth(0.03, 0.1, Math.abs(a)), v + b * c - a * s]
    clay.cloth([[at(-r, 0.05), at(0, 0.052), at(r, 0.05)], [at(-0.002, 0.05 - r), at(0, 0.05 - r), at(0.002, 0.05 - r)]], i % 2 ? '#593a6b' : '#4a2f5a', KIND.linen, (_, j) => [j * 0.1, 0, i * 0.1])
  }
}

function cup(clay: Clay, [u, v]: Spot2, y: number, n: number, turn: number) {
  turned(clay, [u, y, v], [[0.045, 0.001], [0.07, 0.008], [0.078, 0.013], [0.068, 0.013], [0.03, 0.006]], n, CHINA, KIND.gloss, [0, 0], (i) => (i === 4 ? 0.5 : 1))
  turned(clay, [u, y, v], [[0.022, 0.006], [0.026, 0.012], [0.038, 0.036], [0.043, 0.072], [0.041, 0.073], [0.039, 0.062]], n, CHINA, KIND.gloss, [0, 0], (i) => 0.6 + i * 0.08)
  turned(clay, [u, y, v], [[0.04, 0.0625], [0.002, 0.0625]], n, '#7a3d16', KIND.gloss)
  const [c, s] = [Math.cos(turn), Math.sin(turn)]
  wire(clay, [[0.04, 0.06], [0.06, 0.06], [0.066, 0.044], [0.056, 0.028], [0.034, 0.026]].map(([r, h]): Point => [u + r * c, y + h, v + r * s]), 0.0045, CHINA, KIND.gloss, 4)
}

/** A table of so much under its cloth, and supper for a dozen. Returns where something hot stands. */
export function supper(clay: Clay, { u, v, y, long, deep }: { u: number; v: number; y: number; long: number; deep: number }, level: 0 | 1 | 2): Point[] {
  const n = [9, 16, 24][level]
  const [a, b] = [long / 2, deep / 2]
  // the cloth: its top, with the creases of the iron, and its skirt, whose folds open downwards and fall deepest at the corners
  const [nx, nz] = [[8, 2], [20, 5], [42, 9]][level]
  clay.cloth(Array.from({ length: nz + 1 }, (_, i) => Array.from({ length: nx + 1 }, (_, j): Point => {
    const [x, z] = [(j / nx * 2 - 1) * a, (1 - i / nz * 2) * b]
    return [u + x, y + 0.003 * (rough(x * 5, 3, z * 7) - 0.5), v + z]
  })), LINEN, KIND.linen, (i, j) => [j / nx * long, 0, i / nz * deep])
  const round = 0.05
  const run = 4 * (a + b) - 8 * round + 2 * Math.PI * round
  const edge = (s: number, out: number): { at: Spot2; corner: number } => { // from the middle of the front, to the right
    let left = ((s % run) + run) % run
    const sides: [number, number, number, number, number][] = [[a, 0, 1, 1, 0], [b, 1, 0, 0, -1], [a, 0, -1, -1, 0], [b, -1, 0, 0, 1], [a, 0, 1, 1, 0]]
    for (let i = 0; i < 5; i++) {
      const [half, ox, oz, wx, wz] = sides[i]
      const other = i % 2 ? a : b
      const length = i === 0 || i === 4 ? half - round : 2 * (half - round)
      const from = i === 0 ? 0 : -(half - round)
      if (left <= length || i === 4) { const t = from + Math.min(left, length); return { at: [u + ox * (other + out) + wx * t, v + oz * (other + out) + wz * t], corner: Math.exp(-(((half - round - Math.abs(t)) / 0.13) ** 2)) } }
      left -= length
      const arc = Math.PI / 2 * round
      if (left <= arc) { const t = left / round; const [c, d] = [Math.cos(t), Math.sin(t)]; const [cx, cz] = [ox * (other - round) + wx * (half - round), oz * (other - round) + wz * (half - round)]; return { at: [u + cx + (ox * c + wx * d) * (round + out), v + cz + (oz * c + wz * d) * (round + out)], corner: 1 } }
      left -= arc
    }
    return { at: [u, v], corner: 0 }
  }
  const [cols, rows] = [[60, 2], [200, 4], [280, 6]][level]
  const wave = (s: number) => { const t = s / run * 2 * Math.PI; return 0.55 * Math.sin(t * 41 + 1.3 * Math.sin(t * 7)) + 0.3 * Math.sin(t * 23 + 2) + 0.15 * Math.sin(t * 67) }
  const skirt = Array.from({ length: rows + 1 }, (_, i) => Array.from({ length: cols + 1 }, (_, j): Point => {
    const [s, t] = [j / cols * run, 1 - i / rows]
    const { corner } = edge(s, 0)
    const { at } = edge(s, 0.006 * Math.min(1, t * 8) + t * (0.03 + 0.028 * wave(s) * smooth(0, 0.5, t) + 0.05 * corner))
    return [at[0], y - 0.006 * Math.min(1, t * 6) - t * (0.5 - 0.06 * corner), at[1]]
  }))
  clay.cloth(skirt, LINEN, KIND.linen, (i, j) => [j / cols * run, i * 0.1, 0], { shade: (i, j) => { const t = 1 - i / rows; return 0.92 - 0.1 * t + 0.34 * t * Math.min(0.2, wave(j / cols * run)) } })

  const hot: Point[] = []
  for (let i = 0; i < 6; i++) {
    const at: Spot2 = [u - 1.7 + i * 0.68, v + (i % 2 ? 0.16 : -0.14)]
    pie(clay, at, y, n)
    hot.push([at[0], y + 0.12, at[1]])
    const away = i % 2 ? 0.2 : -0.2
    if (level) fork(clay, [at[0] + 0.235, at[1]], y + 0.002, i % 2 ? 0.06 : Math.PI - 0.1)
    napkin(clay, [at[0] - 0.27, at[1] + away * 0.2], y, i * 0.9 + 0.3, level ? 3 : 1)
  }
  for (let i = 0; i < 4; i++) {
    const at: Spot2 = [u - 1.36 + i * 0.92, v + (i % 2 ? -0.27 : 0.3)]
    cup(clay, at, y, Math.round(n * (level ? 0.75 : 0.67)), i * 1.7)
    hot.push([at[0], y + 0.06, at[1]])
  }
  // a pot of tea, and sauce in two bottles whose labels say nothing
  const pot: Point = [u + 0.02, y, v - 0.02]
  turned(clay, pot, [[0.05, 0], [0.056, 0.008], [0.086, 0.045], [0.092, 0.075], [0.078, 0.112], [0.05, 0.13], [0.046, 0.136], [0.03, 0.146], [0.009, 0.15], [0.012, 0.16], [0.008, 0.17], [0.001, 0.172]], n, '#3f2450', KIND.gloss, [0, 0], (i) => Math.min(1, 0.5 + i * 0.15))
  wire(clay, [[0.07, 0.05], [0.115, 0.075], [0.13, 0.115], [0.15, 0.13]].map(([r, h]): Point => [pot[0] - r, y + h, pot[2] + r * 0.3]), 0.013, '#3f2450', KIND.gloss, 6)
  wire(clay, [[0.07, 0.11], [0.12, 0.115], [0.135, 0.08], [0.115, 0.045], [0.08, 0.04]].map(([r, h]): Point => [pot[0] + r, y + h, pot[2] - r * 0.3]), 0.008, '#3f2450', KIND.gloss, 5)
  for (const [x, z, hex, top] of [[0.34, -0.3, '#3a1508', '#15110f'], [1.02, 0.02, '#8c1710', '#c9c2b0']] as const) {
    const at: Point = [u + x, y, v + z]
    turned(clay, at, [[0.029, 0], [0.032, 0.006], [0.032, 0.045]], n, hex, KIND.gloss)
    turned(clay, at, [[0.0325, 0.045], [0.0325, 0.1]], n, '#b3a88e', KIND.plain)
    turned(clay, at, [[0.032, 0.1], [0.031, 0.118], [0.015, 0.15], [0.013, 0.172]], n, hex, KIND.gloss)
    turned(clay, at, [[0.016, 0.17], [0.016, 0.192], [0.001, 0.194]], n, top, KIND.plain)
  }
  return hot
}
