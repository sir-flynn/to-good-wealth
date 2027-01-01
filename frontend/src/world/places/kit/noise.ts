// Small sums that nearly every place needs, and noise that is the same for the same spot.

export const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
/** From 0 at one value to 1 at another, and level at both. */
export const smooth = (from: number, to: number, value: number) => {
  const t = clamp((value - from) / (to - from))
  return t * t * (3 - 2 * t)
}

function chanceAt(x: number, y: number, z: number) {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647 - 1274126177)
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}

/** Smooth noise from 0 to 1, the same for the same point. */
export function noise(x: number, y: number, z: number): number {
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)]
  const ease = (t: number) => t * t * (3 - 2 * t)
  const [a, b, c] = [ease(x - i), ease(y - j), ease(z - k)]
  const row = (q: number, r: number) => mix(chanceAt(i, j + q, k + r), chanceAt(i + 1, j + q, k + r), a)
  return mix(mix(row(0, 0), row(1, 0), b), mix(row(0, 1), row(1, 1), b), c)
}

/** The same at several sizes laid over one another, about nought. */
export function rough(x: number, y: number, z: number, layers = 4): number {
  let [sum, share] = [0, 0.5]
  for (let n = 0; n < layers; n++) {
    sum += (noise(x, y, z) - 0.5) * share
    ;[x, y, z, share] = [x * 2.07 + 5.2, y * 2.07 + 1.3, z * 2.07 + 8.1, share * 0.5]
  }
  return sum
}
