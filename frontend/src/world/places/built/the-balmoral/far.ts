import type { Point, Spot } from '../../kit/building/Faces'
import { column } from '../../kit/building/classical'
import type { Kit } from '../../kit/building/Kit'
import { chance } from '../../kit/random'
import { Mass } from '../../plain/Mass'
import { rect } from '../curves'
import { CALTON, CASTLE, GILES, MONUMENT, SPIRAL, SPIRE } from './measures'
import { oldTown } from './oldtown'
import { prism, SAND } from './parts'
import type { Site } from './rise'

// The skyline that everybody knows, in straight lines from the hotel. Most of it is drawn for an eye some hundreds of metres off.

const [BLACK, GREY, WARM] = ['#4b453d', '#8c8271', '#a19480']

/** The black rocket of stone in the gardens: four legs round a statue, buttresses, and a spire in four stages, bristling with pinnacles. */
function monument({ k, down, detail }: Site) {
  const fine = detail.mouldings
  const [u, v] = MONUMENT
  const y = down(u, v)
  k.group = 'own monument'
  const needle = (x: number, z: number, foot: number, high: number, r: number) => prism(k, SAND, [x, z], 4, [[r, foot], [r, foot + high * 0.55], [r * 1.35, foot + high * 0.58], [r * 0.9, foot + high * 0.64], [0.001, foot + high]], BLACK, Math.PI / 4)
  k.box(SAND, [u - 11, y - 3, v - 11], [u + 11, y + 1.2, v + 11], GREY)
  k.box(SAND, [u - 9.5, y + 1.2, v - 9.5], [u + 9.5, y + 2.2, v + 9.5], GREY)
  const foot = y + 2.2
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const [x, z] = [u + a * 4.8, v + b * 4.8]
    prism(k, SAND, [x, z], 8, [[2, foot], [1.7, foot + 1.5], [1.5, foot + 15]], BLACK)
    needle(x, z, foot + 14, 13, 1.1)
    // a leg of its own further out, tied to the first by a leaning arch
    const [p, q] = [u + a * 8.4, v + b * 8.4]
    prism(k, SAND, [p, q], 4, [[1.5, foot], [1.2, foot + 9]], BLACK)
    needle(p, q, foot + 9, 9, 1.05)
    const [dx, dz] = [-b * 0.4, a * 0.4]
    const at = (x0: number, z0: number, h: number, s: number): Point => [x0 + dx * s, h, z0 + dz * s]
    for (const s of [1, -1]) {
      const corners = [at(p, q, foot + 7, s), at(x, z, foot + 11, s), at(x, z, foot + 13.5, s), at(p, q, foot + 9, s)] as const
      if (s > 0) k.quad(SAND, ...corners, BLACK)
      else k.quad(SAND, corners[1], corners[0], corners[3], corners[2], BLACK)
    }
  }
  for (let side = 0; side < 4; side++) { // the pointed arches between the legs
    const c = [[0, 1], [1, 0], [0, -1], [-1, 0]][side]
    const at = (s: number, h: number): Point => [u + c[0] * 5.4 + c[1] * s, h, v + c[1] * 5.4 - c[0] * s]
    const N = fine ? 6 : 3
    for (let i = 0; i < N; i++) for (const way of [-1, 1]) {
      const edge = (n: number) => [way * 3.4 * (1 - n / N), foot + 8.5 + 4.5 * Math.sqrt(1 - (1 - n / N) ** 2)] as const
      const [[s0, h0], [s1, h1]] = [edge(i), edge(i + 1)]
      const corners = [at(s0, h0), at(s1, h1), at(s1, foot + 15), at(s0, foot + 15)] as const
      if (way < 0) k.quad(SAND, ...corners, BLACK)
      else k.quad(SAND, corners[1], corners[0], corners[3], corners[2], BLACK)
    }
  }
  k.box('ashlar', [u - 1.3, foot, v - 1.3], [u + 1.3, foot + 2, v + 1.3], '#bdb8ac')
  k.lathe('ashlar', u, v, [[1, foot + 2], [1.2, foot + 3], [0.7, foot + 4.4], [0.4, foot + 5], [0, foot + 5.5]], '#d2cec4', 7)
  k.box(SAND, [u - 6, foot + 15, v - 6], [u + 6, foot + 16.2, v + 6], BLACK, '')
  prism(k, SAND, [u, v], 8, [[5.2, foot + 16.2], [4.9, foot + 27], [5.5, foot + 27.5], [5.5, foot + 28.2], [3.7, foot + 28.4], [3.3, foot + 37], [3.9, foot + 37.5], [3.9, foot + 38.1], [2.3, foot + 38.3], [1.9, foot + 46], [2.3, foot + 46.4], [1.5, foot + 46.8], [0.35, foot + 57], [0.001, foot + 59]], BLACK)
  const rings = [[16.2, 5.6, 14, 0.8], [28.2, 4.6, 11, 0.62], [38.1, 3.2, 9, 0.5]] as const
  for (const [h, r, high, thick] of rings) for (let i = 0; i < 8; i++) {
    const a = (i + 0.5) / 8 * Math.PI * 2
    needle(u + Math.sin(a) * r, v + Math.cos(a) * r, foot + h, high, thick)
  }
}

/** A crag: ring over ring of broken rock, its buttresses running from foot to top, with grass on what is flat enough. */
function crag(k: Kit, [u, v]: Spot, [wide, deep]: Spot, rings: readonly (readonly [share: number, y: number, rough: number])[], sides: number, seed: number) {
  const random = chance(seed)
  const buttress = Array.from({ length: sides }, (_, i) => Math.sin(i * 2.1) * 0.5 + random() - 0.5)
  const lines = rings.map(([share, y, rough]) => Array.from({ length: sides }, (_, i): Point => {
    const a = i / sides * Math.PI * 2
    const r = share * (1 + (buttress[i] * 0.7 + (random() - 0.5) * 0.6) * rough)
    return [u + Math.sin(a) * wide * r, y + (random() - 0.5) * rough * 50, v + Math.cos(a) * deep * r]
  }))
  /** The way the crag faces at one of its corners, from what lies beside it, above and below. */
  const face = (n: number, i: number): Point => {
    const [w, e] = [lines[n][(i + sides - 1) % sides], lines[n][(i + 1) % sides]]
    const [low, high] = [lines[Math.max(0, n - 1)][i], lines[Math.min(lines.length - 1, n + 1)][i]]
    const [p, q] = [[e[0] - w[0], e[1] - w[1], e[2] - w[2]], [high[0] - low[0], high[1] - low[1], high[2] - low[2]]]
    const way: Point = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]
    const size = Math.hypot(...way)
    return [way[0] / size, way[1] / size, way[2] / size]
  }
  for (let n = 1; n < lines.length; n++) for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides
    const [a, b, c, d] = [lines[n - 1][i], lines[n - 1][j], lines[n][j], lines[n][i]]
    // the pattern of the rock runs on from one piece to the next
    const along = (at: number, share: number) => at / sides * Math.PI * 2 * wide * share
    const [low, high] = [rings[n - 1][0], rings[n][0]]
    const ways = [face(n - 1, i), face(n - 1, j), face(n, j), face(n, i)]
    k.quad('rock', a, b, c, d, n < 2 ? '#5b6340' : n < 3 ? '#5a5a46' : '#575149', [[along(i, low), a[1]], [along(i + 1, low), b[1]], [along(i + 1, high), c[1]], [along(i, high), d[1]]], ways)
  }
}

/** The castle on its cliff: a long curtain of walls, the round battery, and the palace, the hall and the barracks behind. */
function castle({ k, down, detail, whole }: Site, town: Mass) {
  const [u, v] = CASTLE
  const foot = Math.min(down(u + 150, v - 60), down(u + 60, v - 130), 0) - 6
  const top = 75
  k.group = 'own castle'
  const high = (share: number) => foot + (top - foot) * share
  crag(k, [u, v], [118, 84], [[1.85, foot - 6, 0.04], [1.62, high(0.16), 0.08], [1.4, high(0.32), 0.1], [1.25, high(0.48), 0.13], [1.16, high(0.64), 0.13], [1.08, high(0.8), 0.11], [1.02, high(0.92), 0.07], [0.95, top, 0.02]].filter((_, i) => whole || i % 2 || !i) as [number, number, number][], whole ? 44 : 20, 1130)
  const ring = Array.from({ length: 14 }, (_, i): Spot => {
    const a = Math.PI - i / 14 * Math.PI * 2
    return [u + Math.sin(a) * 110, v + Math.cos(a) * 78]
  })
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % 14]
    const high = top + 6 + (i % 3) * 1.8
    town.wall(a, b, top - 10, top - 10, high, i % 2 ? GREY : '#7f7566')
    if (i % 3 === 0) prism(k, SAND, a, 8, [[5.4, top - 14], [4.6, high + 2], [5.2, high + 2.4], [5.2, high + 3.6], [0.001, high + (i % 2 ? 3.7 : 8)]], '#8a7f6e')
    if (!whole) return
    const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 5)
    for (let j = 0; j < n; j++) { // battlements
      const [x, y] = [a[0] + (b[0] - a[0]) * (j + 0.5) / n, a[1] + (b[1] - a[1]) * (j + 0.5) / n]
      k.box(SAND, [x - 1.2, high - 0.3, y - 1.2], [x + 1.2, high + 1.5, y + 1.2], GREY)
    }
  })
  const house = (du: number, dv: number, w: number, d: number, high: number, pitch: number) => {
    const box = rect(u + du - w / 2, v + dv - d / 2, u + du + w / 2, v + dv + d / 2)
    box.forEach((a, i) => {
      const b = box[(i + 1) % 4]
      town.wall(a, b, top, top + 2, top + high, WARM, [4, 4.5, Math.floor((high - 2) / 4.5), du + i])
    })
    const [[a, c], , [e, f]] = box
    const m = (c + f) / 2
    k.quad('slate', [a, top + high, f], [e, top + high, f], [e, top + high + pitch, m], [a, top + high + pitch, m], '#50535a')
    k.quad('slate', [e, top + high, c], [a, top + high, c], [a, top + high + pitch, m], [e, top + high + pitch, m], '#50535a')
    k.tri(SAND, [e, top + high, f], [e, top + high, c], [e, top + high + pitch, m], GREY)
    k.tri(SAND, [a, top + high, c], [a, top + high, f], [a, top + high + pitch, m], GREY)
  }
  house(56, 20, 22, 58, 27, 6)
  house(20, 48, 46, 16, 20, 7)
  house(8, -6, 34, 18, 22, 7)
  house(-62, 8, 26, 64, 28, 5)
  house(-20, -42, 40, 12, 14, 5)
  house(34, -34, 14, 24, 17, 6)
  house(-88, -20, 18, 22, 15, 6)
  for (const [du, dv, high] of [[45, 49, 34], [67, 49, 33], [67, -9, 32], [-49, 40, 33], [-75, -24, 32]]) prism(k, SAND, [u + du, v + dv], 8, [[2.6, top], [2.6, top + high], [3, top + high + 0.4], [0.001, top + high + 6]], GREY)
  k.lathe(SAND, u + 92, v + 12, [[19, top - 26], [18, top + 12], [18.6, top + 12.5], [18.6, top + 14], [0, top + 14]], GREY, detail.mouldings ? 20 : 10) // the round battery
  prism(k, SAND, [u + 52, v + 2], 8, [[4, top + 20], [4, top + 36], [4.6, top + 36.5], [3, top + 38], [0.001, top + 41]], WARM)
}

/** Calton Hill: a tower like a telescope set on end, and twelve columns of a temple that was never finished. */
function calton({ k, down, detail }: Site) {
  k.group = 'own calton hill'
  const fine = detail.mouldings
  const [u, v] = CALTON.tower
  const y = down(u, v) - 0.6
  const sides = fine ? 16 : 7
  k.box(SAND, [u - 8, y - 4, v - 8], [u + 8, y + 4.5, v + 8], WARM)
  k.lathe(SAND, u, v, [[4.9, y + 4], [4.5, y + 9], [4.9, y + 9.4], [4.3, y + 9.8], [4, y + 16], [4.4, y + 16.4], [3.7, y + 16.8], [3.5, y + 23], [3.9, y + 23.4], [3.1, y + 23.8], [3, y + 28.6], [3.6, y + 29], [3.6, y + 30], [2, y + 30.1], [1.9, y + 32], [0, y + 32.4]], WARM, sides)
  k.lathe('iron', u, v, [[0.16, y + 32], [0.08, y + 40]], '#2c2a28', 4)
  const [p, q] = CALTON.temple
  const h = Math.max(down(p - 14, q), down(p + 14, q), down(p, q)) + 0.4
  k.box(SAND, [p - 17, h - 6, q - 8], [p + 17, h + 2, q + 8], GREY)
  const posts: Spot[] = [...Array.from({ length: 8 }, (_, i): Spot => [p - 14.7 + i * 4.2, q + 5.6]), [p - 14.7, q + 1.4], [p - 14.7, q - 2.8], [p + 14.7, q + 1.4], [p + 14.7, q - 2.8]]
  for (const spot of posts) column(k, SAND, spot, h + 2, h + 12.4, 0.95, WARM, fine ? 10 : 4)
  k.box(SAND, [p - 15.9, h + 12.4, q + 4.4], [p + 15.9, h + 15.2, q + 6.8], WARM, '')
  for (const x of [-14.7, 14.7]) k.box(SAND, [p + x - 1.2, h + 12.4, q - 4], [p + x + 1.2, h + 15.2, q + 4.4], WARM, '')
}

/** A steeple with a crown of stone, a tall black spire, and the coiled hotel to the north. */
function spires({ k, down, detail }: Site) {
  const fine = detail.mouldings
  k.group = 'own spires'
  const [u, v] = GILES
  const y = down(u, v)
  k.box(SAND, [u - 30, y - 8, v - 9], [u + 30, y + 15, v + 9], GREY)
  for (const [z, way] of [[9, 1], [-9, -1]]) k.quad('slate', [u - 30 * way, y + 15, v + z], [u + 30 * way, y + 15, v + z], [u + 30 * way, y + 20, v], [u - 30 * way, y + 20, v], '#565a5e')
  k.box(SAND, [u - 5, y, v - 5], [u + 5, y + 35, v + 5], WARM)
  for (let i = 0; i < 8; i++) { // eight ribs that lean together and carry a small spire
    const a = (i + 0.5) / 8 * Math.PI * 2
    const [p, q] = [Math.sin(a), Math.cos(a)]
    prism(k, SAND, [u + p * 5.3, v + q * 5.3], 4, [[0.7, y + 35], [0.6, y + 38], [0.001, y + 41]], WARM)
    for (const way of [1, -1]) {
      const at = (r: number, h: number): Point => [u + p * r + q * 0.4 * way, y + h, v + q * r - p * 0.4 * way]
      const corners = [[at(5.2, 35), at(3, 41.5), at(3, 43), at(5.2, 37.5)], [at(3, 41.5), at(0.6, 43.5), at(0.6, 45.5), at(3, 43)]] as const
      for (const [b, c, d, e] of corners) k.quad(SAND, ...(way > 0 ? [b, c, d, e] as const : [c, b, e, d] as const), WARM)
    }
  }
  prism(k, SAND, [u, v], 8, [[0.9, y + 43], [1.1, y + 46], [0.5, y + 47], [0.001, y + 50]], WARM)
  const [p, q] = SPIRE
  const h = down(p, q)
  k.box(SAND, [p - 5, h - 4, q - 5], [p + 5, h + 32, q + 5], BLACK)
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) prism(k, SAND, [p + a * 4.6, q + b * 4.6], 4, [[1, h + 30], [0.9, h + 36], [0.001, h + 43]], BLACK)
  prism(k, SAND, [p, q], 8, [[4.6, h + 32], [4, h + 40], [0.001, h + 72]], BLACK)
  const [r, s] = SPIRAL
  const z = down(r, s)
  // one ribbon of bronze that winds up and in, glass between its turns, and a loose end at the top
  const [turns, each] = [5, fine ? 20 : 10]
  const band = (t: number, up: number): Point => {
    const a = t * turns * Math.PI * 2
    const wide = 15 - 10.5 * t ** 1.3 + up * 1.5
    return [r + Math.sin(a) * wide, z + 12 + t * 41 + up * 7.4, s + Math.cos(a) * wide]
  }
  for (let i = 0; i < turns * each; i++) {
    const [t0, t1] = [i / turns / each, (i + 1) / turns / each]
    k.quad('seamed', band(t0, 0), band(t1, 0), band(t1, 1), band(t0, 1), i % 2 ? '#8b7157' : '#7d654d')
    k.quad('seamed', band(t1, 0), band(t0, 0), band(t0, 1), band(t1, 1), '#5b4a39')
  }
  k.lathe('glow', r, s, [[13, z + 12], [12, z + 22], [9, z + 36], [5, z + 50], [0, z + 54]], '#55656d', fine ? 16 : 8)
  k.box('ashlar', [r - 18, z - 3, s - 14], [r + 18, z + 13, s + 14], '#b1a48d')
}

export function far(site: Site) {
  const town = new Mass(true)
  monument(site)
  castle(site, town)
  calton(site)
  spires(site)
  oldTown(site, town)
  site.mass('far town', town, 'fronts')
}
