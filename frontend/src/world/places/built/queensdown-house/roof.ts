import type { Faces, Point, Spot } from '../../kit/building/Faces'
import { BAND, BAY, BRICK, CAPPING, EAVES, RANGE, RIDGE, TILE, WING } from './measures'
import type { House } from './casements'

/** The eaves stand out from the wall and kick up gently, and the roof climbs steeply from a line just within it. */
const [OUT, IN, LOW, BENT] = [0.72, 0.2, EAVES - 0.12, EAVES + 0.5]
const NORTH = '#704332'

/** A slope of tiles with its eaves along the first two corners, which run so that it is seen from outside. Three corners or four. */
export function tiled(k: Faces, corners: readonly Point[], colour = TILE) {
  const [a, b] = corners
  const long = Math.hypot(b[0] - a[0], b[2] - a[2])
  const way: Spot = [(b[0] - a[0]) / long, (b[2] - a[2]) / long]
  const from = a[0] * way[0] + a[2] * way[1]
  const metres = corners.map(([u, y, v]): Spot => {
    const along = u * way[0] + v * way[1]
    const [p, q] = [a[0] + way[0] * (along - from), a[2] + way[1] * (along - from)]
    return [along + 40, a[1] + Math.hypot(u - p, y - a[1], v - q)]
  })
  if (corners.length === 4) k.quad('tiles', corners[0], corners[1], corners[2], corners[3], colour, metres)
  else k.quad('tiles', corners[0], corners[1], corners[2], corners[2], colour, [metres[0], metres[1], metres[2], metres[2]])
}

/** Round tiles along a ridge or a hip. */
export function capping(k: House, a: Point, b: Point, r = 0.11) {
  const way = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
  const level = Math.hypot(way[0], way[2])
  const side: Spot = [way[2] / level, -way[0] / level]
  const pieces = k.fine ? Math.max(2, Math.round(Math.hypot(level, way[1]) / 0.42)) : 1
  const at = (t: number, x: number, h: number, fat: number): Point => [a[0] + way[0] * t + side[0] * x * r * fat, a[1] + way[1] * t + h * r * fat, a[2] + way[2] * t + side[1] * x * r * fat]
  const round: Spot[] = [[1.25, -0.9], [0.8, 0.45], [0, 0.95], [-0.8, 0.45], [-1.25, -0.9]]
  for (let n = 0; n < pieces; n++) for (let i = 0; i < 4; i++) { // each laps over the one before it
    const [t0, t1, p, q] = [n / pieces, (n + 1) / pieces, round[i], round[i + 1]]
    k.quad('bricks', at(t0, q[0], q[1], 1.14), at(t0, p[0], p[1], 1.14), at(t1, p[0], p[1], 0.98), at(t1, q[0], q[1], 0.98), CAPPING)
  }
}

/** A hipped roof over a box: eaves that kick, four steep slopes, and boards under the eaves. */
export function hipped(k: House, [u0, u1]: Spot, [v0, v1]: Spot, top: number, { out = OUT, inner = IN, low = LOW, bent = BENT } = {}) {
  const ring = (by: number, y: number): Point[] => [[u0 - by, y, v1 + by], [u1 + by, y, v1 + by], [u1 + by, y, v0 - by], [u0 - by, y, v0 - by]]
  const [eaves, bend] = [ring(out, low), ring(-inner, bent)]
  const deep = (v1 - v0) > (u1 - u0)
  const run = Math.min(u1 - u0, v1 - v0) / 2 - inner
  const ridge: [Point, Point] = deep ? [[(u0 + u1) / 2, top, v1 - inner - run], [(u0 + u1) / 2, top, v0 + inner + run]] : [[u0 + inner + run, top, (v0 + v1) / 2], [u1 - inner - run, top, (v0 + v1) / 2]]
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    const tone = i === 2 ? NORTH : TILE
    tiled(k, [eaves[i], eaves[j], bend[j], bend[i]], tone)
    const ends = deep ? [[ridge[0]], [ridge[1], ridge[0]], [ridge[1]], [ridge[0], ridge[1]]][i] : [[ridge[1], ridge[0]], [ridge[1]], [ridge[0], ridge[1]], [ridge[0]]][i]
    tiled(k, [bend[i], bend[j], ...ends], tone)
    capping(k, eaves[i], bend[i])
    capping(k, bend[i], ridge[deep ? (i < 2 ? 0 : 1) : i === 1 || i === 2 ? 1 : 0])
    // the edge of the tiles, a white gutter board, and boards beneath
    const [p, q] = [eaves[i], eaves[j]]
    const [c, d] = [ring(-0.05, low - 0.14)[i], ring(-0.05, low - 0.14)[j]]
    k.quad('bricks', [p[0], low - 0.06, p[2]], [q[0], low - 0.06, q[2]], q, p, '#7a4433')
    const [e, f] = [ring(out - 0.06, low - 0.14)[i], ring(out - 0.06, low - 0.14)[j]]
    k.quad('painted', e, f, [f[0], low - 0.02, f[2]], [e[0], low - 0.02, e[2]], BAND)
    k.quad('painted', c, d, f, e, '#b8ab8e')
  }
  capping(k, ridge[0], ridge[1])
}

/** The low cone over a round bay, run back into the hip behind it. */
export function bayRoof(k: House, u: number) {
  const v = WING.front
  const [r, top, low, N] = [BAY.radius + 0.55, EAVES + BAY.cone, LOW - 0.02, k.fine ? 14 : 8]
  const at = (i: number, by = r, y = low): Point => {
    const a = (i / N - 0.5) * Math.PI
    return [u + Math.sin(a) * by, y, v + Math.cos(a) * by]
  }
  const apex: Point = [u, top, v]
  for (let i = 0; i < N; i++) {
    const [p, q] = [at(i), at(i + 1)]
    const [m, n] = [at(i, r * 0.72, low + 0.36), at(i + 1, r * 0.72, low + 0.36)] // it kicks at its foot as the great roof does
    tiled(k, [p, q, n, m])
    tiled(k, [m, n, apex])
    k.quad('bricks', at(i, r, low - 0.06), at(i + 1, r, low - 0.06), q, p, '#7a4433')
    k.quad('painted', at(i, r - 0.06, low - 0.14), at(i + 1, r - 0.06, low - 0.14), at(i + 1, r - 0.06, low - 0.02), at(i, r - 0.06, low - 0.02), BAND)
    k.quad('painted', at(i, BAY.radius - 0.1, low - 0.14), at(i + 1, BAY.radius - 0.1, low - 0.14), at(i + 1, r - 0.06, low - 0.14), at(i, r - 0.06, low - 0.14), '#b8ab8e')
  }
  const back = v - 2.4
  for (const side of [-1, 1]) {
    const edge: Point[] = [[u + side * r * 0.72, low + 0.36, v], [u + side * r * 0.72, low + 0.36, back], [u, top, back], apex]
    tiled(k, side > 0 ? edge : [edge[1], edge[0], edge[3], edge[2]])
  }
  capping(k, [u, top, back], apex)
}

/** The roof between the wings, whose ridge meets theirs, with its one small dormer. */
function range(k: House) {
  const [u0, u1, middle] = [-WING.middle, WING.middle, (RANGE.front + RANGE.back) / 2]
  for (const [edge, out] of [[RANGE.front, 1], [RANGE.back, -1]]) {
    const [foot, bend] = [edge + out * OUT, edge - out * IN]
    const line = (v: number, y: number): [Point, Point] => (out > 0 ? [[u0, y, v], [u1, y, v]] : [[u1, y, v], [u0, y, v]])
    const [a, b] = line(foot, LOW)
    const [c, d] = line(bend, BENT)
    const [e, f] = line(middle, RIDGE)
    const tone = out > 0 ? TILE : NORTH
    tiled(k, [a, b, d, c], tone)
    tiled(k, [c, d, f, e], tone)
    k.quad('bricks', [a[0], LOW - 0.06, foot], [b[0], LOW - 0.06, foot], b, a, '#7a4433')
    k.quad('painted', [a[0], LOW - 0.14, foot - out * 0.06], [b[0], LOW - 0.14, foot - out * 0.06], [b[0], LOW - 0.02, foot - out * 0.06], [a[0], LOW - 0.02, foot - out * 0.06], BAND)
    k.quad('painted', [a[0], LOW - 0.14, edge - out * 0.05], [b[0], LOW - 0.14, edge - out * 0.05], [b[0], LOW - 0.14, foot - out * 0.06], [a[0], LOW - 0.14, foot - out * 0.06], '#b8ab8e')
  }
  capping(k, [u0, RIDGE, middle], [u1, RIDGE, middle])
}

/** What a chimney ends in: bricks stepped out and in again, two pale bands, a cap and its pots. */
function head(k: House, u0: number, v0: number, u1: number, v1: number, top: number) {
  const ring = (by: number, y0: number, y1: number, finish: string, colour: string) => k.box(finish, [u0 - by, y0, v0 - by], [u1 + by, y1, v1 + by], colour, '')
  ring(0.045, top - 1.75, top - 1.62, 'painted', '#cdbb98')
  ring(0.06, top - 0.95, top - 0.78, 'bricks', BRICK)
  ring(0.12, top - 0.78, top - 0.58, 'bricks', '#99563f')
  ring(0.18, top - 0.58, top - 0.38, 'bricks', BRICK)
  ring(0.2, top - 0.38, top - 0.28, 'painted', '#cdbb98')
  ring(0.07, top - 0.28, top - 0.1, 'bricks', '#8d4d39')
  ring(0.02, top - 0.1, top, 'concrete', '#8f8578')
  const along = u1 - u0 >= v1 - v0
  for (const t of [-0.32, 0, 0.32]) {
    const [u, v] = [(u0 + u1) / 2 + (along ? t * (u1 - u0) : 0), (v0 + v1) / 2 + (along ? 0 : t * (v1 - v0))]
    k.lathe('bricks', u, v, [[0.17, top - 0.04], [0.15, top + 0.1], [0.125, top + 0.55], [0.16, top + 0.58], [0.16, top + 0.66], [0.1, top + 0.66], [0.09, top + 0.5], [0, top + 0.45]], t ? '#a8654a' : '#b0795a', k.fine ? 10 : 6)
  }
}

/** Three tall stacks of soft red brick, taller than anybody needs: that is the style. */
function chimneys(k: House) {
  // the great one stands outside the left wall, and is drawn in over two sloping shoulders of tiles
  const [wall, out, v] = [-WING.middle - WING.half, 1.15, -0.5]
  const u0 = wall - out
  const half = (y: number) => (y <= 2.7 ? 1.55 : y >= 3.6 ? 0.85 : 1.55 - 0.7 * (y - 2.7) / 0.9)
  const block = (y0: number, y1: number) => {
    const [p, q] = [half(y0), half(y1)]
    k.quad('bricks', [u0, y0, v - p], [u0, y0, v + p], [u0, y1, v + q], [u0, y1, v - q], BRICK)
    if (p === q) {
      k.quad('bricks', [u0, y0, v + p], [wall + 0.4, y0, v + p], [wall + 0.4, y1, v + q], [u0, y1, v + q], BRICK)
      k.quad('bricks', [wall + 0.4, y0, v - p], [u0, y0, v - p], [u0, y1, v - q], [wall + 0.4, y1, v - q], BRICK)
    } else {
      tiled(k, [[u0 - 0.05, y0 - 0.04, v + p + 0.06], [wall, y0 - 0.04, v + p + 0.06], [wall, y1, v + q], [u0 - 0.05, y1, v + q]])
      tiled(k, [[wall, y0 - 0.04, v - p - 0.06], [u0 - 0.05, y0 - 0.04, v - p - 0.06], [u0 - 0.05, y1, v - q], [wall, y1, v - q]])
    }
  }
  block(-0.6, 2.7)
  block(2.7, 3.6)
  const top = 14.6
  k.box('bricks', [u0, 3.6, v - 0.85], [u0 + 1.7, top - 0.1, v + 0.85], BRICK)
  head(k, u0, v - 0.85, u0 + 1.7, v + 0.85, top)
  const middle = (RANGE.front + RANGE.back) / 2
  k.box('bricks', [-2.7, 9, middle - 0.45], [-1.1, 14.1, middle + 0.45], BRICK)
  head(k, -2.7, middle - 0.45, -1.1, middle + 0.45, 14.2)
  k.box('bricks', [5.65, 9, -1.5], [6.55, 14.5, 0.3], BRICK)
  head(k, 5.65, -1.5, 6.55, 0.3, 14.6)
}

export function roofs(k: House) {
  for (const side of [-1, 1]) {
    const u = side * WING.middle
    hipped(k, [u - WING.half, u + WING.half], [WING.back, WING.front], RIDGE)
    bayRoof(k, u)
  }
  range(k)
  chimneys(k)
}

