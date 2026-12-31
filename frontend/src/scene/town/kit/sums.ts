export type Spot = readonly [x: number, z: number]

export const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value))
export const mix = (a: number, b: number, share: number) => a + (b - a) * share
export function smooth(from: number, to: number, value: number) {
  const t = clamp((value - from) / (to - from))
  return t * t * (3 - 2 * t)
}

/** Uneven ground: two layers of smooth random hills, from about -1 to 1. */
export function noise(seed: number) {
  const corner = (x: number, z: number) => {
    let n = Math.imul(x, 374761393) ^ Math.imul(z, 668265263) ^ Math.imul(seed | 0, 1274126177)
    n = Math.imul(n ^ (n >>> 13), 1274126177)
    return ((n ^ (n >>> 16)) >>> 0) / 2147483648 - 1
  }
  const one = (x: number, z: number) => {
    const [i, j] = [Math.floor(x), Math.floor(z)]
    const [f, g] = [x - i, z - j]
    const [u, v] = [f * f * (3 - 2 * f), g * g * (3 - 2 * g)]
    return mix(mix(corner(i, j), corner(i + 1, j), u), mix(corner(i, j + 1), corner(i + 1, j + 1), u), v)
  }
  return (x: number, z: number) => one(x, z) * 0.7 + one(x * 2.3 + 7, z * 2.3) * 0.3
}

export function inside(polygon: readonly Spot[], x: number, z: number) {
  let within = false
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [[ax, az], [bx, bz]] = [polygon[i], polygon[j]]
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) within = !within
  }
  return within
}

/** How far a point is from a line of points. */
export function fromLine(line: readonly Spot[], x: number, z: number) {
  let least = Infinity
  for (let i = 1; i < line.length; i++) {
    const [[ax, az], [bx, bz]] = [line[i - 1], line[i]]
    const [dx, dz] = [bx - ax, bz - az]
    const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))
    const [u, v] = [x - ax - dx * t, z - az - dz * t]
    least = Math.min(least, u * u + v * v)
  }
  return Math.sqrt(least)
}
