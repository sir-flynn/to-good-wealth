import type { Faces, Point } from '../../kit/building/Faces'
import type { Shape } from '../../kit/shape'

// The tall black cab, as it was drawn for Claridge's.

const [GLASS, DARK, CHROME] = ['#26323c', '#0b0b0c', '#9a9da1']

/** Shares the light of faces that meet at nearly the same slant, as pressed steel does. */
export function pressed(shape: Shape): Shape {
  const { position: { array: at }, normal: { array: normal } } = shape.attributes
  const meet = new Map<string, number[]>()
  const key = (i: number) => [0, 1, 2].map((n) => Math.round(at[i * 3 + n] * 400)).join()
  for (let i = 0; i < at.length / 3; i++) meet.set(key(i), [...(meet.get(key(i)) ?? []), i])
  const was = normal.slice()
  for (const those of meet.values()) for (const i of those) {
    const sum = [0, 0, 0]
    for (const j of those) if (was[i * 3] * was[j * 3] + was[i * 3 + 1] * was[j * 3 + 1] + was[i * 3 + 2] * was[j * 3 + 2] > 0.66) for (const n of [0, 1, 2]) sum[n] += was[j * 3 + n]
    const long = Math.hypot(...sum) || 1
    for (const n of [0, 1, 2]) normal[i * 3 + n] = sum[n] / long
  }
  return shape
}

/** A skin over rings of as many points, the first at the tail: each runs from the right of the car over its top to the left. */
function skin(f: Faces, finish: string, rings: readonly (readonly Point[])[], colour: string, ends = true) {
  for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j + 1 < rings[i].length; j++) f.quad(finish, rings[i][j], rings[i][j + 1], rings[i + 1][j + 1], rings[i + 1][j], colour)
  if (!ends) return
  const [a, b] = [rings[0], rings[rings.length - 1]]
  for (let j = 1; j + 1 < a.length; j++) {
    f.tri(finish, a[0], a[j + 1], a[j], colour)
    f.tri(finish, b[0], b[j], b[j + 1], colour)
  }
}

/** A London cab of no make: a tall round-shouldered cabin, a short upright nose between round wings, and a lamp on its roof. Its nose is towards v. */
export function cab(fine: boolean) {
  return (f: Faces) => {
    const W = 0.9
    /** From the tail to the nose: how far, how low, how high, and how far in from the widest. */
    const body: [number, number, number, number][] = fine
      ? [[-2.28, 0.5, 0.82, 0.2], [-2.24, 0.36, 1.0, 0.08], [-2.05, 0.28, 1.08, 0.02], [-1.5, 0.26, 1.1, 0], [0.9, 0.26, 1.1, 0], [1.1, 0.26, 1.08, 0.02], [1.7, 0.27, 1.02, 0.05], [2.05, 0.3, 0.97, 0.09], [2.22, 0.36, 0.9, 0.16], [2.28, 0.44, 0.8, 0.26]]
      : [[-2.28, 0.4, 0.95, 0.12], [-1.9, 0.28, 1.1, 0], [1, 0.26, 1.1, 0], [2.05, 0.3, 0.97, 0.09], [2.28, 0.4, 0.84, 0.22]]
    const ring = ([z, low, high, inset]: (typeof body)[number]): Point[] => {
      const w = W - inset
      return [[w - 0.08, low, z], [w, low + 0.16, z], [w, high - 0.24, z], [w - 0.05, high - 0.08, z], [w - 0.2, high, z], [0, high + 0.04, z], [-w + 0.2, high, z], [-w + 0.05, high - 0.08, z], [-w, high - 0.24, z], [-w, low + 0.16, z], [-w + 0.08, low, z]]
    }
    skin(f, 'paint', body.map(ring), '#ffffff')
    // the cabin: painted pillars and roof, with the glass a little within them
    const cabin = (by: number): Point[][] => {
      const all: [number, number, number, number][] = [[-2.12, 1.05, 1.2, 0.07], [-2.02, 1.05, 1.52, 0.12], [-1.78, 1.05, 1.72, 0.16], [-1.3, 1.05, 1.8, 0.17], [-0.3, 1.05, 1.83, 0.17], [0.35, 1.05, 1.8, 0.17], [0.62, 1.05, 1.72, 0.17], [0.95, 1.05, 1.36, 0.11], [1.18, 1.05, 1.1, 0.06]]
      return all.map(([z, low, high, inset]): Point[] => {
        const w = W - inset - by
        const top = Math.max(low + 0.02, high - by * 0.4)
        const foot = W - 0.05 - by
        return [[foot, low, z], [w + 0.02, Math.max(low, top - 0.2), z], [w - 0.06, top - 0.06, z], [w - 0.2, top, z], [0, top + 0.03, z], [-w + 0.2, top, z], [-w + 0.06, top - 0.06, z], [-w - 0.02, Math.max(low, top - 0.2), z], [-foot, low, z]]
      })
    }
    const glass = cabin(0.012)
    skin(f, 'fittings', glass, GLASS, false)
    const shell = cabin(0)
    skin(f, 'paint', shell.slice(1, 7).map((each) => each.slice(1, 8)), '#ffffff', false)
    for (const side of [0, 1]) for (const [z0, z1, lean] of [[-2.1, -1.55, 0.1], [-0.72, -0.6, 0], [0.34, 0.46, 0.14]] as const) { // the pillars between its windows
      const x = (y: number) => (side ? -1 : 1) * (W - 0.045 - (y - 1.05) * 0.14)
      const q: Point[] = [[x(1.05), 1.05, z1 + lean * 1.8], [x(1.05), 1.05, z0], [x(1.68), 1.66, z0 + (z0 < -2 ? 0.16 : 0)], [x(1.68), 1.66, z1 - lean * 0.4]]
      if (side) f.quad('paint', q[1], q[0], q[3], q[2], '#ffffff')
      else f.quad('paint', q[0], q[1], q[2], q[3], '#ffffff')
    }
    for (const z of [-1.38, 1.42]) for (const side of [-1, 1]) { // wheels in dark arches
      const N = fine ? 14 : 8
      const at = (i: number, r: number, x: number): Point => [side * x, 0.33 + Math.sin(i / N * Math.PI * 2) * r, z + Math.cos(i / N * Math.PI * 2) * r]
      for (let i = 0; i < N; i++) {
        const disc = (x: number, r0: number, r1: number, tone: string) => (side > 0 ? f.quad('fittings', at(i + 1, r1, x), at(i, r1, x), at(i, r0, x), at(i + 1, r0, x), tone) : f.quad('fittings', at(i, r1, x), at(i + 1, r1, x), at(i + 1, r0, x), at(i, r0, x), tone))
        if (at(i, 1, 0)[1] > 0.2 || at(i + 1, 1, 0)[1] > 0.2) disc(0.904, 0.3, 0.42, '#060607')
        disc(0.915, 0.2, 0.33, DARK)
        disc(0.925, 0.001, 0.2, '#84878b')
      }
    }
    for (const side of [-1, 1]) { // a bright line under the windows, the edges of its doors, and their handles
      const strip = (z0: number, z1: number, y0: number, y1: number, x: number, tone: string) => {
        const q: Point[] = [[side * x, y0, z1], [side * x, y0, z0], [side * x, y1, z0], [side * x, y1, z1]]
        if (side > 0) f.quad('fittings', q[0], q[1], q[2], q[3], tone)
        else f.quad('fittings', q[1], q[0], q[3], q[2], tone)
      }
      strip(-1.95, 1.05, 1.035, 1.055, W - 0.035, CHROME)
      if (fine) for (const z of [-0.66, 0.42, -1.5]) strip(z - 0.008, z + 0.008, 0.4, 0.86, W + 0.003, DARK)
      if (fine) for (const z of [-0.84, 0.24]) strip(z - 0.08, z + 0.08, 0.76, 0.79, W + 0.006, CHROME)
    }
    // an upright grille, round lamps, bumpers, tail lamps, and the lamp on its roof
    f.box('fittings', [-0.34, 0.5, 2.2], [0.34, 0.88, 2.31], CHROME, '')
    f.box('fittings', [-0.29, 0.54, 2.2], [0.29, 0.83, 2.322], DARK, '')
    if (fine) for (let i = -3; i <= 3; i++) f.box('fittings', [i * 0.08 - 0.008, 0.54, 2.2], [i * 0.08 + 0.008, 0.83, 2.33], CHROME, '')
    for (const side of [-1, 1]) {
      const N = fine ? 12 : 6
      for (let i = 0; i < N; i++) {
        const at = (n: number, r: number, z: number): Point => [side * 0.56 + Math.cos(n / N * Math.PI * 2) * r, 0.74 + Math.sin(n / N * Math.PI * 2) * r, z]
        f.tri('fittings', [side * 0.56, 0.74, 2.27], at(i, 0.1, 2.262), at(i + 1, 0.1, 2.262), '#fffaf0')
        f.quad('fittings', at(i, 0.1, 2.262), at(i, 0.125, 2.24), at(i + 1, 0.125, 2.24), at(i + 1, 0.1, 2.262), CHROME)
      }
      f.box('fittings', [side * 0.69 - 0.07, 0.68, -2.3], [side * 0.69 + 0.07, 0.96, -2.2], '#a01010', '')
      f.box('paint', [side * 0.98 - 0.07, 1.06, 0.72], [side * 0.98 + 0.07, 1.22, 0.84], '#ffffff', '')
    }
    f.box('fittings', [-0.8, 0.36, 2.2], [0.8, 0.47, 2.36], '#1a1b1d', '')
    f.box('fittings', [-0.8, 0.38, -2.36], [0.8, 0.5, -2.2], '#1a1b1d', '')
    f.box('fittings', [-0.26, 0.56, -2.31], [0.26, 0.67, -2.2], '#b9a23c', '')
    f.box('shine', [-0.24, 1.83, 0.24], [0.24, 1.97, 0.4], '#ffb048', '')
  }
}
