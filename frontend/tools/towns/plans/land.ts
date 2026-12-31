// Shapes for drawing a plan with: each says how far inside it a point lies, in metres. Only the plan maker uses them, never the game.
import { clamp, mix, noise, type Spot } from '../../../src/scene/town/kit/sums'

export type Field = (x: number, z: number) => number

/** An island: rounder at the corners than a box, fuller than an ellipse. */
export const isle = (cx: number, cz: number, a: number, b: number, power = 2.6): Field => (x, z) =>
  (1 - (Math.abs((x - cx) / a) ** power + Math.abs((z - cz) / b) ** power) ** (1 / power)) * Math.min(a, b)
export const ellipse = (cx: number, cz: number, a: number, b: number): Field => (x, z) => {
  const [u, v] = [(x - cx) / a, (z - cz) / b]
  const k = Math.hypot(u, v)
  return k < 1e-6 ? Math.min(a, b) : ((1 - k) * k) / (Math.hypot(u / a, v / b) || 1e-6)
}
export const box = (cx: number, cz: number, a: number, b: number, round = 1): Field => (x, z) => {
  const [u, v] = [Math.abs(x - cx) - a + round, Math.abs(z - cz) - b + round]
  return round - Math.hypot(Math.max(u, 0), Math.max(v, 0)) - Math.min(Math.max(u, v), 0)
}
export const strip = (line: readonly Spot[], half: number): Field => {
  const parts = line.slice(1).map(([bx, bz], i) => ({ ax: line[i][0], az: line[i][1], dx: bx - line[i][0], dz: bz - line[i][1] }))
  return (x, z) => {
    let least = Infinity
    for (const { ax, az, dx, dz } of parts) {
      const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))
      least = Math.min(least, (x - ax - dx * t) ** 2 + (z - az - dz * t) ** 2)
    }
    return half - Math.sqrt(least)
  }
}
/** Two shapes as one, with the corner between them rounded by `k` metres. */
export const join = (a: Field, b: Field, k = 0): Field => (x, z) => blend(a(x, z), b(x, z), k)
export const cut = (a: Field, b: Field, k = 0): Field => (x, z) => -blend(-a(x, z), b(x, z), k)
function blend(a: number, b: number, k: number) {
  if (!k) return Math.max(a, b)
  const h = clamp(0.5 + (0.5 * (a - b)) / k)
  return mix(b, a, h) + k * h * (1 - h)
}
/** A coast that wanders. */
export const ragged = (shape: Field, seed: number, by = 2.6, size = 0.07): Field => {
  const n = noise(seed)
  return (x, z) => shape(x, z) + n(x * size, z * size) * by
}

// ---------- lines
export const arc = (cx: number, cz: number, rx: number, rz: number, from: number, to: number, parts = 40): Spot[] =>
  Array.from({ length: parts + 1 }, (_, i) => {
    const a = (mix(from, to, i / parts) * Math.PI) / 180
    return [cx + Math.sin(a) * rx, cz + Math.cos(a) * rz]
  })
/** A smooth line through a few points. */
export function curve(points: readonly Spot[], steps = 10): Spot[] {
  const at = (i: number) => points[clamp(i, 0, points.length - 1)]
  const line: Spot[] = []
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    for (let k = 0; k < steps; k++) {
      const t = k / steps
      const along = (j: 0 | 1) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)
      line.push([along(0), along(1)])
    }
  }
  return [...line, points[points.length - 1]]
}
export const bent = (z: number, half: number, curl: number, cx = 0, parts = 40): Spot[] =>
  Array.from({ length: parts + 1 }, (_, i) => {
    const x = mix(-half, half, i / parts)
    return [cx + x, z - x * x * curl]
  })

/** A line that can be measured along. */
export function measured(line: readonly Spot[]) {
  const at = [0]
  for (let i = 1; i < line.length; i++) at.push(at[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]))
  const long = at[at.length - 1]
  return {
    long,
    /** The point `s` metres along, and the way the line runs there; beyond either end it goes straight on. */
    point(s: number) {
      let i = 1
      while (i < at.length - 1 && at[i] < s) i++
      const t = (s - at[i - 1]) / (at[i] - at[i - 1] || 1)
      const [[ax, az], [bx, bz]] = [line[i - 1], line[i]]
      const l = Math.hypot(bx - ax, bz - az) || 1
      return { x: ax + (bx - ax) * t, z: az + (bz - az) * t, tx: (bx - ax) / l, tz: (bz - az) / l }
    },
  }
}
/** The same line, moved to its left by `off` metres (to its right when negative), seen from above with +z down the page. */
export function beside(line: readonly Spot[], off: number): Spot[] {
  const way = measured(line)
  return Array.from({ length: 41 }, (_, i) => {
    const p = way.point((way.long * i) / 40)
    return [p.x + p.tz * off, p.z - p.tx * off]
  })
}
