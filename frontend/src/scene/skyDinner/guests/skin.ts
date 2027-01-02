import { Vector3 } from 'three'
import type { Finish } from '../../../models/sculpt/finish'
import type { Sculptor } from '../../../models/sculpt/Sculptor'

/** How far a place is from a shape, in metres: below zero inside it. */
export type Shape = (x: number, y: number, z: number) => number
export type Bounds = readonly [x0: number, y0: number, z0: number, x1: number, y1: number, z1: number]
export type Point = readonly [x: number, y: number, z: number]

/** Two shapes as one, grown into each other over `k` metres. */
export const blend = (a: number, b: number, k: number): number => {
  const h = Math.max(0, k - Math.abs(a - b)) / k
  return Math.min(a, b) - h * h * k * 0.25
}
export const without = (a: number, b: number, k: number): number => -blend(-a, b, k)

/** A limb with round ends, as thick as `r0` at one and `r1` at the other. */
export function limb([ax, ay, az]: Point, [bx, by, bz]: Point, r0: number, r1: number): Shape {
  const [dx, dy, dz] = [bx - ax, by - ay, bz - az]
  const long = dx * dx + dy * dy + dz * dz
  return (x, y, z) => {
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / long))
    return Math.hypot(x - ax - t * dx, y - ay - t * dy, z - az - t * dz) - r0 - (r1 - r0) * t
  }
}
export function egg([cx, cy, cz]: Point, [rx, ry, rz]: Point): Shape {
  return (x, y, z) => {
    const [a, b, c] = [(x - cx) / rx, (y - cy) / ry, (z - cz) / rz]
    const far = Math.hypot(a, b, c)
    return far < 1e-4 ? -Math.min(rx, ry, rz) : (far * (far - 1)) / Math.hypot(a / rx, b / ry, c / rz)
  }
}

const BLOCK = 4
/** The corners of a cell, and its twelve edges by the corners at their ends. */
const CORNERS = [0, 1, 2, 3, 4, 5, 6, 7].map((c) => [c & 1, (c >> 1) & 1, c >> 2] as const)
const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]] as const

/**
 * Draws a skin over a shape, on a grid: one point in each cell that its surface passes through, set down on the surface itself. It takes the page
 * longer than anything else of the evening, so it stops for breath after every layer.
 */
export function* drawSkin(s: Sculptor, shape: Shape, [x0, y0, z0, x1, y1, z1]: Bounds, cell: number, finish: Finish | ((x: number, y: number, z: number) => Finish)): Generator<void, void> {
  const [nx, ny, nz] = [x1 - x0, y1 - y0, z1 - z0].map(long => Math.ceil(long / cell / BLOCK) * BLOCK + 1)
  const field = new Float32Array(nx * ny * nz)
  const row = nx * ny
  const half = (BLOCK / 2) * cell
  const reach = half * Math.sqrt(3) * 1.12 // from the middle of a block to its corners, and a little for shapes that are not exact
  for (let k = 0; k < nz; k += BLOCK) {
    for (let j = 0; j < ny; j += BLOCK) for (let i = 0; i < nx; i += BLOCK) {
      const middle = shape(x0 + i * cell + half, y0 + j * cell + half, z0 + k * cell + half)
      const far = Math.abs(middle) > reach
      for (let c = k; c < Math.min(nz, k + BLOCK); c++) for (let b = j; b < Math.min(ny, j + BLOCK); b++) for (let a = i; a < Math.min(nx, i + BLOCK); a++) {
        field[a + nx * b + row * c] = far ? middle : shape(x0 + a * cell, y0 + b * cell, z0 + c * cell)
      }
    }
    yield
  }
  const points = new Int32Array(nx * ny * nz).fill(-1)
  const offsets = CORNERS.map(([a, b, c]) => a + nx * b + row * c)
  const [p, n] = [new Vector3(), new Vector3()]
  const e = cell * 0.35
  for (let k = 0; k < nz - 1; k++) {
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const here = i + nx * j + row * k
      let inside = 0
      for (let c = 0; c < 8; c++) if (field[here + offsets[c]] < 0) inside++
      if (inside === 0 || inside === 8) continue
      let [count, x, y, z] = [0, 0, 0, 0]
      for (const [from, to] of EDGES) {
        const [a, b] = [field[here + offsets[from]], field[here + offsets[to]]]
        if (a < 0 === b < 0) continue
        const t = a / (a - b)
        const [f, g] = [CORNERS[from], CORNERS[to]]
        x += f[0] + (g[0] - f[0]) * t
        y += f[1] + (g[1] - f[1]) * t
        z += f[2] + (g[2] - f[2]) * t
        count++
      }
      p.set(x0 + (i + x / count) * cell, y0 + (j + y / count) * cell, z0 + (k + z / count) * cell)
      for (let turn = 0; turn < 2; turn++) {
        n.set(shape(p.x + e, p.y, p.z) - shape(p.x - e, p.y, p.z), shape(p.x, p.y + e, p.z) - shape(p.x, p.y - e, p.z), shape(p.x, p.y, p.z + e) - shape(p.x, p.y, p.z - e))
        if (n.lengthSq() < 1e-12) n.set(0, 1, 0)
        n.normalize()
        if (turn === 0) p.addScaledVector(n, -Math.max(-cell / 2, Math.min(cell / 2, shape(p.x, p.y, p.z))))
      }
      points[here] = s.vertex(p, n, typeof finish === 'function' ? finish(p.x, p.y, p.z) : finish)
    }
    yield
  }
  const face = (a: number, b: number, c: number, d: number, flip: boolean) => {
    if (points[a] < 0 || points[b] < 0 || points[c] < 0 || points[d] < 0) return
    if (flip) s.quad(points[d], points[c], points[b], points[a])
    else s.quad(points[a], points[b], points[c], points[d])
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const at = i + nx * j + row * k
    const here = field[at] < 0
    if (here !== field[at + 1] < 0) face(at - nx - row, at - row, at, at - nx, !here)
    if (here !== field[at + nx] < 0) face(at - 1 - row, at - 1, at, at - row, !here)
    if (here !== field[at + row] < 0) face(at - 1 - nx, at - nx, at, at - 1, !here)
  }
  yield
}
