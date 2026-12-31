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

/** Whether a point lies in the triangle a, b, c, or on its edge. These run anticlockwise when z is taken as up. */
const within = ([ax, az]: Spot, [bx, bz]: Spot, [cx, cz]: Spot, [x, z]: Spot) =>
  (bx - ax) * (z - az) - (bz - az) * (x - ax) >= 0 && (cx - bx) * (z - bz) - (cz - bz) * (x - bx) >= 0 && (ax - cx) * (z - cz) - (az - cz) * (x - cx) >= 0

/** Cuts a shape into triangles, a corner at a time. Each is three places in the shape's own list, in its own order. */
export function cutUp(shape: readonly Spot[]): [number, number, number][] {
  const turn = (a: number, b: number, c: number) => (shape[b][0] - shape[a][0]) * (shape[c][1] - shape[a][1]) - (shape[b][1] - shape[a][1]) * (shape[c][0] - shape[a][0])
  let area = 0
  shape.forEach(([x, z], i) => { const [u, v] = shape[(i + 1) % shape.length]; area += x * v - u * z })
  const way = Math.sign(area)
  const left = shape.map((_, i) => i)
  const made: [number, number, number][] = []
  while (left.length > 2) {
    const n = left.length
    const around = (i: number) => [left[(i + n - 1) % n], left[i], left[(i + 1) % n]] as [number, number, number]
    const flat = left.findIndex((_, i) => Math.abs(turn(...around(i))) < 1e-9)
    if (flat >= 0) { left.splice(flat, 1); continue }
    const ear = left.findIndex((_, i) => {
      const [a, b, c] = around(i)
      if (turn(a, b, c) * way <= 0) return false
      const [p, q] = way > 0 ? [shape[a], shape[c]] : [shape[c], shape[a]]
      return !left.some((k) => k !== a && k !== b && k !== c && within(p, shape[b], q, shape[k]))
    })
    if (ear < 0) break
    made.push(around(ear))
    left.splice(ear, 1)
  }
  return made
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
