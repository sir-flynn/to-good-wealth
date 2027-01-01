import { Faces, type Point } from '../building/Faces'
import type { Shape } from '../shape'

/** Faces that meet more squarely than this keep their edge: the cosine between them. */
const SMOOTH = 0.72

/** A saloon of no make, to stand where somebody looks at it: its body, in the colour each is given, and its glass, wheels and lamps, which are alike in all. About 420 triangles; its nose is towards v. */
export function saloon(): Record<'body' | 'rest', Shape> {
  const k = new Faces(() => 0.5)
  const [W, GLASS, DARK, TRIM] = [0.92, '#10151b', '#0b0b0c', '#8f9296']
  /** From its tail to its nose: how far, how low, how high, and how far in from the widest. */
  const body: [z: number, low: number, waist: number, inset: number][] = [[-2.4, 0.46, 0.74, 0.3], [-2.34, 0.34, 0.94, 0.13], [-2.05, 0.27, 1.01, 0.04], [-1.4, 0.24, 1.03, 0], [0.75, 0.24, 1, 0], [1.6, 0.26, 0.93, 0.02], [2.1, 0.3, 0.82, 0.08], [2.32, 0.36, 0.7, 0.2], [2.38, 0.44, 0.58, 0.38]]
  /** Across it from one side over the top to the other. */
  const ring = ([z, low, waist, inset]: (typeof body)[number]): Point[] => {
    const w = W - inset
    return [[w - 0.1, low, z], [w, low + 0.2, z], [w - 0.03, waist - 0.16, z], [w - 0.15, waist - 0.02, z], [0, waist + 0.05, z], [-w + 0.15, waist - 0.02, z], [-w + 0.03, waist - 0.16, z], [-w, low + 0.2, z], [-w + 0.1, low, z]]
  }
  const rings = body.map(ring)
  for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < 8; j++) k.quad('paint', rings[i][j], rings[i][j + 1], rings[i + 1][j + 1], rings[i + 1][j], '#ffffff')
  for (const [at, flip] of [[0, true], [rings.length - 1, false]] as const) for (let j = 1; j < 8; j++) {
    const [a, b, c] = [rings[at][0], rings[at][j], rings[at][j + 1]]
    if (flip) k.tri('paint', a, c, b, '#d8d8d8')
    else k.tri('paint', a, b, c, '#d8d8d8')
  }
  // the cabin: dark glass all round under a painted roof
  const cabin: [number, number, number][] = [[-1.86, 1, 0.78], [-0.95, 1.4, 0.6], [0.02, 1.43, 0.6], [1.06, 0.97, 0.77]]
  const up = cabin.map(([z, y, w]): [Point, Point] => [[w, y, z], [-w, y, z]])
  const foot = (z: number): [Point, Point] => [[0.82, 0.99, z], [-0.82, 0.99, z]]
  k.quad('fittings', up[0][0], up[0][1], up[1][1], up[1][0], GLASS)
  k.quad('paint', up[1][0], up[1][1], up[2][1], up[2][0], '#ffffff')
  k.quad('fittings', up[2][0], up[2][1], up[3][1], up[3][0], GLASS)
  for (const side of [0, 1] as const) {
    const face = (a: Point, b: Point, c: Point, d: Point, tone: string) => {
      const of = tone === '#ffffff' ? 'paint' : 'fittings'
      if (side) k.quad(of, b, a, d, c, tone)
      else k.quad(of, a, b, c, d, tone)
    }
    face(foot(0.98)[side], foot(-1.72)[side], up[1][side], up[2][side], GLASS)
    const x = side ? -0.83 : 0.83
    face([x, 0.97, 0.98], [x, 0.97, -1.72], [x, 1.01, -1.72], [x, 1.01, 0.98], TRIM)
    face([x * 0.93, 1, -0.3], [x * 0.93, 1, -0.42], [x * 0.77, 1.4, -0.42], [x * 0.77, 1.4, -0.3], '#ffffff')
  }
  for (const z of [-1.42, 1.46]) for (const side of [-1, 1]) { // wheels, with a pale hub
    const N = 12
    const at = (i: number, r: number, x: number): Point => [side * x, 0.34 + Math.sin(i / N * Math.PI * 2) * r, z + Math.cos(i / N * Math.PI * 2) * r]
    for (let i = 0; i < N; i++) {
      const fan = (x: number, r: number, tone: string) => (side > 0 ? k.tri('fittings', [side * x, 0.34, z], at(i + 1, r, x), at(i, r, x), tone) : k.tri('fittings', [side * x, 0.34, z], at(i, r, x), at(i + 1, r, x), tone))
      fan(0.935, 0.34, DARK)
      fan(0.945, 0.2, '#6d7074')
    }
  }
  for (const side of [-1, 1]) { // lamps
    k.box('fittings', [side * 0.6 - 0.2, 0.6, 2.14], [side * 0.6 + 0.2, 0.71, 2.34], '#fffaf0', '')
    k.box('fittings', [side * 0.62 - 0.22, 0.74, -2.37], [side * 0.62 + 0.22, 0.85, -2.2], '#a01010', '')
  }
  const made = k.raise()
  const of = (name: string) => made.find(({ finish }) => finish === name)!.shape
  return { body: rounded(of('paint')), rest: of('fittings') }
}

/** Shares the light of faces that meet at nearly the same slant, as pressed steel does. */
function rounded(shape: Shape): Shape {
  const { position: { array: at }, normal: { array: normal } } = shape.attributes
  const faces = new Map<string, number[]>()
  const key = (i: number) => [0, 1, 2].map((n) => Math.round(at[i * 3 + n] * 500)).join()
  for (let i = 0; i < at.length / 3; i++) faces.set(key(i), [...(faces.get(key(i)) ?? []), i])
  const was = normal.slice()
  for (const those of faces.values()) for (const i of those) {
    const sum = [0, 0, 0]
    for (const j of those) if (was[i * 3] * was[j * 3] + was[i * 3 + 1] * was[j * 3 + 1] + was[i * 3 + 2] * was[j * 3 + 2] > SMOOTH) for (const n of [0, 1, 2]) sum[n] += was[j * 3 + n]
    const long = Math.hypot(...sum) || 1
    for (const n of [0, 1, 2]) normal[i * 3 + n] = sum[n] / long
  }
  return shape
}
