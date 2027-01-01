import { Faces, type Point, type Spot } from '../../kit/building/Faces'
import type { Shape } from '../../kit/shape'
import { facing, limb, skin } from './draw'

// An estate car of no make, its nose towards v, all of it in one finish: what each face is of comes with its place on the surface. See `coach` in glow.ts.
const [PAINT, GLASS, CHROME, BLACK, HEAD, TAIL] = [0, 1, 2, 3, 4, 5]
const of = (what: number): [Spot, Spot, Spot, Spot] => [[what, 0], [what, 0], [what, 0], [what, 0]]
const TONES = ['#23503c', '#8b93a2', '#c9ccd0', '#131416', '#fff4de', '#b01812'] as const

/** How wide it is at its doors, and its flanks from tail to nose: how far along, how low, how high, and how far in. */
const W = 0.92
const BODY: readonly (readonly [z: number, low: number, waist: number, inset: number])[] = [
  [-2.4, 0.52, 0.74, 0.3], [-2.38, 0.42, 0.88, 0.16], [-2.32, 0.35, 0.95, 0.09], [-2.15, 0.29, 0.985, 0.045], [-1.8, 0.25, 1, 0.015], [-1.1, 0.23, 1, 0], [0, 0.22, 0.985, 0], [0.7, 0.22, 0.97, 0],
  [1.05, 0.23, 0.95, 0.005], [1.5, 0.25, 0.905, 0.015], [1.9, 0.27, 0.85, 0.045], [2.15, 0.3, 0.79, 0.1], [2.3, 0.35, 0.72, 0.18], [2.38, 0.42, 0.64, 0.3], [2.4, 0.48, 0.58, 0.42],
]
/** Its roof from tail to windscreen: how far along, how high, and how wide. */
const ROOF: readonly (readonly [z: number, y: number, half: number])[] = [[-1.98, 1.4, 0.6], [-1.75, 1.455, 0.615], [-1.1, 1.485, 0.62], [-0.4, 1.485, 0.62], [0.1, 1.45, 0.61]]
const [WHEELS, AXLE, TYRE] = [[-1.42, 1.45], 0.335, 0.335]

export function estate(): Shape {
  const k = new Faces(() => 0.5)
  const face = (what: number, corners: readonly [Point, Point, Point, Point], towards: Point, tone: string = TONES[what]) => facing(k, 'coach', corners, tone, towards, of(what))
  const box = (what: number, [x0, y0, z0]: Point, [x1, y1, z1]: Point, tone: string = TONES[what]) => {
    const P = (x: number, y: number, z: number): Point => [x ? x1 : x0, y ? y1 : y0, z ? z1 : z0]
    for (const n of [0, 1]) {
      face(what, [P(n, 0, 0), P(n, 0, 1), P(n, 1, 1), P(n, 1, 0)], [n * 2 - 1, 0, 0], tone)
      face(what, [P(0, n, 0), P(1, n, 0), P(1, n, 1), P(0, n, 1)], [0, n * 2 - 1, 0], tone)
      face(what, [P(0, 0, n), P(1, 0, n), P(1, 1, n), P(0, 1, n)], [0, 0, n * 2 - 1], tone)
    }
  }
  // the steel, over its flanks and its bonnet in one
  const half: (z: number, low: number, waist: number, inset: number) => Point[] = (z, low, waist, inset) => {
    const w = W - inset
    return [[w - 0.1, low, z], [w - 0.025, low + 0.05, z], [w - 0.002, low + (waist - low) * 0.35, z], [w, low + (waist - low) * 0.62, z], [w - 0.02, waist - 0.075, z], [w - 0.07, waist - 0.02, z], [w - 0.2, waist + 0.012, z], [w * 0.4, waist + 0.04, z]]
  }
  const rings = BODY.map(([z, low, waist, inset]) => {
    const right = half(z, low, waist, inset)
    return [...right, ...right.toReversed().map(([x, y, q]): Point => [-x, y, q])]
  })
  const dark = new Set([0, 14, 15]) // its sills and its floor are black
  skin(k, 'coach', rings, (_, j) => (dark.has(j) ? '#101813' : TONES[PAINT]), of(PAINT))
  for (const [ring, way] of [[rings[0], -1], [rings[rings.length - 1], 1]] as const) for (let j = 0; j < 7; j++) face(PAINT, [ring[j], ring[j + 1], ring[14 - j], ring[15 - j]], [0, 0, way])

  // the cabin: a roof that is round across, glass on every side, and pillars between
  const foot = (z: number, side: number): Point => [side * 0.83, 0.97, z]
  const roof = ROOF.map(([z, y, w]): Point[] => [-1, -0.94, -0.6, 0, 0.6, 0.94, 1].map((t) => [t * w, y - [0.035, 0.008, 0, 0, 0, 0.008, 0.035][Math.round((t + 1) * 3)] + 0.02 * (1 - t * t), z]))
  for (let i = 0; i + 1 < roof.length; i++) for (let j = 0; j < 6; j++) face(PAINT, [roof[i][j], roof[i + 1][j], roof[i + 1][j + 1], roof[i][j + 1]], [j === 0 ? -0.6 : j === 5 ? 0.6 : 0, 1, 0])
  const [front, back] = [roof[roof.length - 1], roof[0]]
  const screen = (edge: readonly Point[], z: number, rise: number, way: number) => {
    for (let j = 0; j < 6; j++) {
      const at = (n: number): Point => [edge[n][0] / 0.61 * 0.78, rise, z - way * 0.05 * (edge[n][0] / 0.61) ** 2]
      face(j === 0 || j === 5 ? PAINT : GLASS, [at(j), at(j + 1), edge[j + 1], edge[j]], [0, 0.5, way])
    }
  }
  screen(front, 1.02, 0.985, 1)
  screen(back, -2.24, 1, -1)
  for (const side of [-1, 1]) {
    const top = (z: number): Point => {
      const i = Math.max(1, ROOF.findIndex((each) => each[0] >= z))
      const [[z0, y0, w0], [z1, y1, w1]] = [ROOF[i - 1], ROOF[i]]
      const t = Math.min(1, Math.max(0, (z - z0) / (z1 - z0)))
      return [side * (w0 + (w1 - w0) * t), y0 + (y1 - y0) * t - 0.035, z]
    }
    const out = (p: Point, by: number): Point => [p[0] + side * by, p[1], p[2]]
    /** A piece of its side between two lines from sill to roof. */
    const pane = (what: number, a: number, b: number, c: number, d: number, by = 0) => face(what, [out(foot(a, side), by), out(foot(b, side), by), out(top(d), by), out(top(c), by)], [side, 0.4, 0])
    pane(GLASS, -2.15, -1.1, -1.96, -1.04)
    pane(GLASS, -1.1, -0.06, -1.04, -0.06)
    pane(GLASS, -0.06, 0.94, -0.06, 0.1)
    for (const [a, b, c, d] of [[-2.22, -2.06, -1.98, -1.86], [-1.15, -1.05, -1.09, -0.99], [-0.11, -0.01, -0.11, -0.01], [0.86, 0.98, 0.03, 0.1]]) pane(PAINT, a, b, c, d, 0.008)
    // bright metal round the windows, a rail on the roof
    for (const [y0, y1, x] of [[0.965, 0.99, 0.842]]) face(CHROME, [[side * x, y0, -2.2], [side * x, y0, 0.99], [side * (x - 0.008), y1, 0.97], [side * (x - 0.008), y1, -2.18]], [side, 0.3, 0])
    limb(k, 'coach', [side * 0.55, 1.535, -1.7], [side * 0.55, 1.535, -0.1], 0.014, 0.014, '#6f7377', 5)
    for (const z of [-1.7, -0.9, -0.1]) box(CHROME, [side * 0.55 - 0.012, 1.48, z - 0.03], [side * 0.55 + 0.012, 1.535, z + 0.03], '#6f7377')
    // the gaps of its doors, their handles, a strip along its flank, and a mirror
    for (const z of [-1.02, -0.06, 0.96]) face(BLACK, [[side * (W + 0.002), 0.34, z - 0.006], [side * (W + 0.002), 0.34, z + 0.006], [side * (W - 0.012), 0.9, z + 0.006], [side * (W - 0.012), 0.9, z - 0.006]], [side, 0, 0])
    for (const z of [-0.84, 0.12]) box(CHROME, [side * 0.905 - 0.018, 0.805, z], [side * 0.905 + 0.018, 0.83, z + 0.17])
    box(BLACK, [side * 0.91 - 0.016, 0.47, -1.02], [side * 0.91 + 0.022, 0.52, 1.02])
    box(PAINT, [side * 0.92 - 0.06, 0.99, 0.72], [side * 0.92 + 0.07, 1.1, 0.8])
    face(GLASS, [[side * 0.92 - 0.05, 1, 0.717], [side * 0.92 + 0.06, 1, 0.717], [side * 0.92 + 0.06, 1.09, 0.717], [side * 0.92 - 0.05, 1.09, 0.717]], [0, 0, -1])
    // lamps that turn the corners
    box(HEAD, [side * 0.55 - 0.15, 0.61, 2.1], [side * 0.55 + 0.15, 0.7, 2.345])
    box(TAIL, [side * 0.76 - 0.07, 0.72, -2.36], [side * 0.76 + 0.08, 0.94, -2.2])
    for (const z of WHEELS) {
      const N = 20
      const at = (i: number, r: number, x: number): Point => [side * x, AXLE + Math.sin(i / N * Math.PI * 2) * r, z + Math.cos(i / N * Math.PI * 2) * r]
      for (let i = 0; i < N; i++) {
        const ring = (x: number, r0: number, r1: number, what: number, tone: string) => face(what, [at(i, r0, x), at(i + 1, r0, x), at(i + 1, r1, x), at(i, r1, x)], [side, 0, 0], tone)
        if (i <= N / 2) ring(0.917, 0.3, TYRE + 0.065, BLACK, '#08090a') // the arch over it
        ring(0.932, 0.225, TYRE, BLACK, '#17181a')
        ring(0.936, 0.195, 0.228, CHROME, '#b9bdc2')
        ring(0.926, 0.06, 0.2, i % 4 < 2 ? CHROME : BLACK, i % 4 < 2 ? '#9a9ea4' : '#1a1b1d')
        ring(0.934, 0.001, 0.062, CHROME, '#8a8e93')
        face(BLACK, [at(i, TYRE, 0.932), at(i + 1, TYRE, 0.932), at(i + 1, TYRE, 0.7), at(i, TYRE, 0.7)], [0, Math.sin((i + 0.5) / N * Math.PI * 2), Math.cos((i + 0.5) / N * Math.PI * 2)], '#131416')
      }
    }
  }
  // its nose and its tail: a grille, bumpers, and a plate with nothing on it
  box(BLACK, [-0.36, 0.55, 2.3], [0.36, 0.7, 2.41], '#1b1d1f')
  box(CHROME, [-0.38, 0.7, 2.28], [0.38, 0.72, 2.418])
  for (const y of [0.6, 0.65]) box(CHROME, [-0.35, y, 2.4], [0.35, y + 0.008, 2.416])
  box(BLACK, [-0.6, 0.35, 2.2], [0.6, 0.46, 2.42], '#1b1d1f')
  box(BLACK, [-0.74, 0.36, -2.44], [0.74, 0.5, -2.28], '#1b1d1f')
  box(CHROME, [-0.72, 0.495, -2.446], [0.72, 0.51, -2.3])
  box(HEAD, [-0.26, 0.64, -2.412], [0.26, 0.74, -2.38], '#8d8a7c')
  box(CHROME, [-0.32, 0.8, -2.4], [0.32, 0.822, -2.34])
  face(BLACK, [[-0.84, 0.215, -2.1], [0.84, 0.215, -2.1], [0.84, 0.215, 2.1], [-0.84, 0.215, 2.1]], [0, -1, 0])
  return k.raise()[0].shape
}
