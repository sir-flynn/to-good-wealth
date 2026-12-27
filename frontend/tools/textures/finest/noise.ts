type Random = () => number
type Noise = (x: number, y: number) => number

const ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10)
const wrap = (i: number, count: number) => ((i % count) + count) % count

/** Gradient noise from about -1 to 1 over the unit square, without a seam and without the square blobs of simpler noise. */
export function gradientNoise(columns: number, rows: number, random: Random): Noise {
  const angles = Float32Array.from({ length: columns * rows }, () => random() * Math.PI * 2)
  const gx = angles.map(Math.cos)
  const gy = angles.map(Math.sin)
  return (x, y) => {
    const px = x * columns
    const py = y * rows
    const i = Math.floor(px)
    const j = Math.floor(py)
    const dx = px - i
    const dy = py - j
    const [left, right] = [wrap(i, columns), wrap(i + 1, columns)]
    const [near, far] = [wrap(j, rows) * columns, wrap(j + 1, rows) * columns]
    const slope = (k: number, u: number, v: number) => gx[k] * u + gy[k] * v
    const u = ease(dx)
    const front = slope(left + near, dx, dy) * (1 - u) + slope(right + near, dx - 1, dy) * u
    const back = slope(left + far, dx, dy - 1) * (1 - u) + slope(right + far, dx - 1, dy - 1) * u
    return (front + (back - front) * ease(dy)) * 1.5
  }
}

/** Several layers of it, each twice as fine and half as strong as the last. */
export function layeredNoise(columns: number, rows: number, layers: number, random: Random): Noise {
  const all = Array.from({ length: layers }, (_, i) => gradientNoise(columns * 2 ** i, rows * 2 ** i, random))
  return (x, y) => all.reduce((sum, noise, i) => sum + noise(x, y) / 2 ** i, 0) / 1.5
}

/** 1 on the winding lines where a noise crosses zero, falling to 0 within `width` of them. */
export const ridge = (noise: number, width: number) => Math.max(0, 1 - Math.abs(noise) / width)

export const ramp = (from: number, to: number, value: number) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)))
  return t * t * (3 - 2 * t)
}
