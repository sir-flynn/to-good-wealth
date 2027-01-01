import type { Point, Spot } from '../../kit/building/Faces'
import { wall as wallOf } from '../../kit/building/Walls'
import { chance } from '../../kit/random'
import type { Work } from '../kind'
import { EAST, GATE, INK, RAILWAY, SOUTH, STREET, tint, WEST } from './measures'
import { board, cut, limb, many, placed } from './parts'

// The street before the gate, the brick arches over the way from it, and the railway on its bank in the east.

const ARCHES = { line: 93, west: -106, pier: 8.6, wide: 6.6, spring: 2.5, high: 7.2, deep: 11, count: 18 }

/** Setts, granite kerbs, and pavements of pale slabs, all a little over the ground. */
function road({ k, to, at, whole, cars }: Work) {
  const { near, far, west, east } = STREET
  k.group = 'own street'
  const strip = (finish: string, v0: number, v1: number, up: number, colour: string, u0 = west, u1 = east, step = 12) => {
    for (let u = u0; u < u1; u += step) {
      const b = Math.min(u1, u + step)
      k.quad(finish, [u, at(u, v1) + up, v1], [b, at(b, v1) + up, v1], [b, at(b, v0) + up, v0], [u, at(u, v0) + up, v0], colour)
    }
  }
  strip('setts', near, far, 0.03, '#67625f')
  strip('setts', far + 3.2, ARCHES.line, 0.05, '#716a62', -106, 50)
  strip('flags', SOUTH + 0.16, near - 0.3, 0.15, '#a39c8e')
  strip('flags', SOUTH - 0.7, SOUTH + 0.16, 0.13, '#a39c8e', -GATE.half - 0.1, GATE.half + 0.1)
  strip('flags', far + 0.3, far + 3.2, 0.15, '#a79f94')
  const kerb = (v0: number, v1: number) => {
    for (let u = west; u < east; u += 12) {
      const y = at(u, v0)
      k.box('ashlar', [u, y - 0.2, v0], [Math.min(east, u + 12), y + 0.165, v1], INK.granite)
    }
  }
  // the kerb is let down before the gate
  kerb(near - 0.3, near)
  kerb(far, far + 0.3)
  kerb(far + 3.2, far + 3.35)
  for (const v of [near + 0.16, near + 0.42]) strip('painted', v, v + 0.07, 0.036, '#b6a24c', west, -9)
  for (const v of [near + 0.16, near + 0.42]) strip('painted', v, v + 0.07, 0.036, '#b6a24c', 9, east)
  // a crossing before the gate, for those who come with children
  for (let u = -3.3; u < 3; u += 1.2) strip('worn', near + 0.25, far - 0.25, 0.036, '#c9c5ba', u, u + 0.62)
  // the street ends at the railway's bank
  k.box('oldbrick', [east, at(0, SOUTH) - 1, SOUTH + 1], [east + 0.5, at(0, SOUTH) + 2.7, ARCHES.line], '#75503f')
  k.box('ashlar', [east - 0.08, at(0, SOUTH) + 2.7, SOUTH + 0.9], [east + 0.58, at(0, SOUTH) + 2.86, ARCHES.line], '#a08c6d', '')
  cars([{ at: [-34, 69.1], turn: Math.PI / 2, colour: '#31506b' }, { at: [-40.5, 69.1], turn: Math.PI / 2, colour: '#8c9196' }, { at: [31, 69.1], turn: Math.PI / 2, colour: '#7c2f2c' }, { at: [-58, 75], turn: -Math.PI / 2, colour: '#c9c6bd' }, { at: [-22, 90.6], turn: 0.1, colour: '#3c4640' }, { at: [38, 90.4], turn: 3.1, colour: '#5f6a75' }])
  if (!whole) return
  many({ to }, 'garden things drains', (s) => s.box('iron', [-0.24, 0, -0.16], [0.24, 0.012, 0.16], '#2c2d2e'), [-30, -4, 22].map((u) => ({ at: [u, at(u, near + 0.2) + 0.035, near + 0.24] as const })), { spare: 'detail', casts: false })
}

/** A railway on arches of brick, each with a workshop in it. */
function arches(work: Work) {
  const { k, at, whole } = work
  const { line, west, pier, wide, spring, high, deep, count } = ARCHES
  const y = at(0, line)
  const east = west + count * pier
  const steps = whole ? 14 : 8
  k.group = 'own arches'
  const openings = Array.from({ length: count }, (_, i): Spot[] => {
    const m = west + (i + 0.5) * pier
    return [[m - wide / 2, y], ...Array.from({ length: steps + 1 }, (_, n): Spot => [m - Math.cos(n / steps * Math.PI) * wide / 2, y + spring + Math.sin(n / steps * Math.PI) * wide / 2 * 0.94]), [m + wide / 2, y]]
  })
  // drawn from pier to pier, or the long thin faces would show
  openings.forEach((hole, i) => {
    const [u0, u1] = [west + i * pier, west + (i + 1) * pier]
    const outline: Spot[] = [[u0, y - 1], [u0, y + high], [u1, y + high], [u1, y - 1], [hole[hole.length - 1][0], y - 1], ...hole.toReversed(), [hole[0][0], y - 1]]
    cut(k, 'oldbrick', outline, [], line + 0.7, line, ['#94604f', '#9b6652', '#8b5949'][i % 3], { edge: '#6b4539' })
    const W = wallOf([u0 + 0.2, line + 0.66], [u1 - 0.2, line + 0.66])
    const door = ['#2f4a44', '#5b2f2c', '#3b4658', '#4c4a3a', '#6d5a3c'][(i * 7) % 5]
    k.face('boards', W, 0, pier - 0.4, y - 0.5, y + 3.1, -0.02, door)
    k.face('panes', W, 0, pier - 0.4, y + 3.1, y + 6, -0.02, i % 3 ? '#e9b878' : '#9db0b8')
    k.block('painted', W, 0, pier - 0.4, y + 3, y + 3.22, -0.1, 0.1, '#c9bda6')
    for (const s of whole ? [1.9, 3.1, 4.2, 5.3, 6.5] : [3, 5.4]) k.block('painted', W, s - 0.05, s + 0.05, y - 0.1, y + 5.6, -0.05, 0.05, '#2b2c2d')
    if (i % 2) k.face('panes', W, 3.2, 5.2, y + 1.1, y + 2.5, 0.01, '#e6b06c')
    k.box('oldbrick', [u0 - 0.5, y - 1, line - 0.24], [u0 + 0.5, y + high - 0.9, line], '#8a5848')
  })
  k.box('ashlar', [west - 0.3, y + high - 0.9, line - 0.3], [east + 0.3, y + high - 0.55, line + 0.3], '#9f886b', '')
  k.box('oldbrick', [west - 0.3, y + high - 0.55, line - 0.12], [east + 0.3, y + high + 0.6, line + 0.35], '#8f5c4b', '')
  k.box('ashlar', [west - 0.3, y + high + 0.6, line - 0.2], [east + 0.3, y + high + 0.78, line + 0.43], '#a8906f', '')
  k.box('oldbrick', [west, y - 1, line + 0.8], [east, y + high, line + deep], '#744539')
  k.cap('ballast', [[west, line + 0.4], [east, line + 0.4], [east, line + deep], [west, line + deep]], y + high + 0.06, '#70655a')
  for (const v of [line + 3.4, line + 7.2]) k.quad('track', [west, y + high + 0.1, v + 1.3], [east, y + high + 0.1, v + 1.3], [east, y + high + 0.1, v - 1.3], [west, y + high + 0.1, v - 1.3], '#7b6f62', [[0, 1.3], [count * pier, 1.3], [count * pier, -1.3], [0, -1.3]])
  k.box('oldbrick', [west, y + high, line + deep - 0.4], [east, y + high + 0.7, line + deep], '#744539')
}

/** So far along the railway and so far to its right as it runs north, as a spot; with the way it runs there. */
function onRails(share: number, out: number): { at: Spot; way: Spot } {
  const { line } = RAILWAY
  const s = Math.min(line.length - 1.0001, Math.max(0, share * (line.length - 1)))
  const [a, b] = [line[Math.floor(s)], line[Math.floor(s) + 1]]
  const t = s - Math.floor(s)
  const long = Math.hypot(b[0] - a[0], b[1] - a[1])
  const way: Spot = [(b[0] - a[0]) / long, (b[1] - a[1]) / long]
  return { at: [a[0] + (b[0] - a[0]) * t - way[1] * out, a[1] + (b[1] - a[1]) * t + way[0] * out], way }
}

function railway(work: Work) {
  const { k, at, whole } = work
  const { half, line, level } = RAILWAY
  const y = at(0, 0) + level
  k.group = 'own railway'
  const n = line.length - 1
  const TRACKS = [-5.6, -2.2, 2.2, 5.6]
  let run = 0
  for (let i = 0; i < n; i++) {
    const [s0, s1] = [i / n, (i + 1) / n]
    const on = (s: number, out: number, up: number): Point => {
      const [u, v] = onRails(s, out).at
      return [u, y + up, v]
    }
    const long = Math.hypot(line[i + 1][0] - line[i][0], line[i + 1][1] - line[i][1])
    const strip = (finish: string, a: number, b: number, up: number, down: number, colour: string) => k.quad(finish, on(s0, a, up), on(s0, b, down), on(s1, b, down), on(s1, a, up), colour, [[run, a], [run, b], [run + long, b], [run + long, a]])
    strip('ballast', -half, half, 0, 0, '#75695d')
    strip('ballast', half, half + 3, 0, -2, '#6a6350')
    strip('ballast', -half - 3, -half, -2, 0, '#6a6350')
    for (const track of TRACKS) {
      strip('track', track - 1.3, track + 1.3, 0.05, 0.05, '#7b6f62')
      for (const side of [-0.72, 0.72]) {
        const r = track + side
        strip('steel', r - 0.04, r + 0.04, 0.2, 0.2, '#a79c92')
        if (whole) for (const e of [-0.04, 0.04]) {
          const [a, b] = e > 0 ? [0.2, 0.05] : [0.05, 0.2]
          strip('rusty', r + e - 0.001, r + e + 0.001, a, b, '#6b4838')
        }
      }
      if (whole) for (const [up, r] of [[5.7, 0.016], [6.9, 0.02]]) limb(k, 'iron', on(s0, track, up), on(s1, track, up), r, r, '#3c3f42', 3)
    }
    run += long
  }
  // masts on both sides with a light beam between them
  for (let i = 1; i < 8; i++) {
    const s = i / 8
    const [p, q] = [onRails(s, -half + 0.6).at, onRails(s, half - 0.6).at]
    for (const [u, v] of [p, q]) limb(k, 'iron', [u, y - 0.4, v], [u, y + 7.5, v], 0.15, 0.11, '#6f767a', whole ? 6 : 4)
    for (const up of [6.9, 7.4]) limb(k, 'iron', [p[0], y + up, p[1]], [q[0], y + up, q[1]], 0.05, 0.05, '#6f767a', 4)
    if (whole) for (let m = 0; m < 10; m++) {
      const at2 = (t: number, up: number): Point => [p[0] + (q[0] - p[0]) * t, y + up, p[1] + (q[1] - p[1]) * t]
      limb(k, 'iron', at2(m / 10, m % 2 ? 7.4 : 6.9), at2((m + 1) / 10, m % 2 ? 6.9 : 7.4), 0.025, 0.025, '#6f767a', 3)
    }
  }
  train(work, y)
}

/** Four cars in dark blue and white, on their way into town, with their lamps lit. */
function train({ k, whole }: Work, y: number) {
  const LONG = 22.6
  const total = RAILWAY.line.slice(1).reduce((sum, [u, v], i) => sum + Math.hypot(u - RAILWAY.line[i][0], v - RAILWAY.line[i][1]), 0)
  k.group = 'own train'
  for (let car = 0; car < 4; car++) {
    const s = 0.345 + car * (LONG + 0.8) / total
    const { at: spot, way } = onRails(s, -2.2)
    const put = placed(spot, y + 0.2, Math.atan2(way[0], way[1]))
    const [NAVY, WHITE, h] = ['#1d3157', '#d8dad8', LONG / 2]
    board(k, 'gloss', put, [-1.3, 0.35, -h + 0.8], [1.3, 0.85, h - 0.8], '#26282c')
    // the body, drawn in at its shoulders
    const shape: Spot[] = [[1.34, 0.8], [1.4, 1.5], [1.38, 2.9], [1.18, 3.45], [0.7, 3.72], [0, 3.78]]
    const ring = [...shape, ...shape.slice(0, -1).reverse().map(([x, up]): Spot => [-x, up])]
    for (let i = 0; i + 1 < ring.length; i++) {
      const [[x0, y0], [x1, y1]] = [ring[i], ring[i + 1]]
      k.quad('gloss', put(x0, y0, h), put(x0, y0, -h), put(x1, y1, -h), put(x1, y1, h), i > 2 && i < 7 ? '#8d9294' : NAVY)
    }
    for (const end of [-1, 1]) {
      const flatEnd = ring.map(([x, up]) => put(x, up, end * h))
      for (let i = 1; i + 1 < flatEnd.length; i++) k.tri('gloss', flatEnd[0], end > 0 ? flatEnd[i] : flatEnd[i + 1], end > 0 ? flatEnd[i + 1] : flatEnd[i], car === (end > 0 ? 3 : 0) ? '#d4c23c' : NAVY)
    }
    for (const side of [-1, 1]) {
      const sheet = (finish: string, z0: number, z1: number, y0: number, y1: number, out: number, colour: string) => {
        const [a, b] = side > 0 ? [z1, z0] : [z0, z1]
        k.quad(finish, put(side * (1.4 + out), y0, a), put(side * (1.4 + out), y0, b), put(side * (1.4 + out), y1, b), put(side * (1.4 + out), y1, a), colour)
      }
      sheet('gloss', -h, h, 1.12, 1.24, 0.008, WHITE)
      for (let i = 0; i < 9; i++) {
        const z = -h + 1.9 + i * (LONG - 3.8) / 8
        if (i === 2 || i === 6) sheet('gloss', z - 0.75, z + 0.75, 0.86, 2.9, 0.012, WHITE)
        sheet('panes', z - (i === 2 || i === 6 ? 0.5 : 0.86), z + (i === 2 || i === 6 ? 0.5 : 0.86), 1.62, 2.62, 0.02, '#ffdca0')
      }
    }
    for (const end of whole ? [-1, 1] : []) if (car === (end > 0 ? 3 : 0)) {
      const face = (x0: number, x1: number, y0: number, y1: number, finish: string, colour: string) => {
        const [a, b] = end > 0 ? [x0, x1] : [x1, x0]
        k.quad(finish, put(a, y0, end * (h + 0.02)), put(b, y0, end * (h + 0.02)), put(b, y1, end * (h + 0.02)), put(a, y1, end * (h + 0.02)), colour)
      }
      face(-1.05, 1.05, 1.9, 2.95, 'panes', '#5d6b74')
      for (const x of [-0.95, 0.95]) face(x - 0.16, x + 0.16, 1.05, 1.3, 'glow', end > 0 ? '#c8442f' : '#fff0cf')
    }
  }
}

/** What grows on ground that nobody tends: birch, willow and buddleia on the bank, lower where the hill of tombs is seen over them. */
function scrub({ plant, whole, detail }: Work) {
  const random = chance(64)
  const [birch, willow, low]: Parameters<Work['plant']>[1][number][][] = [[], [], []]
  const n = whole ? 150 : detail.shadows ? 90 : 64
  for (let i = 0; i < n; i++) {
    const v = -125 + random() * 215
    const near = onRails((204 - v) / 383, -RAILWAY.half - 3.4).at[0]
    const u = EAST + 4 + random() * Math.max(3, near - EAST - 5)
    if (v > 60 && u < STREET.east + 3) continue
    const tombs = v > -95 && v < 52
    const sort = random()
    if (sort < (tombs ? 0.1 : 0.3)) birch.push({ at: [u, v], high: (tombs ? 4 : 5.5) + random() * 2, tint: tint(1.1, 1.15, 0.9) })
    else if (sort < 0.55) willow.push({ at: [u, v], high: (tombs ? 2.6 : 4) + random() * 2, tint: tint(1.05, 1.15, 0.9) })
    else low.push({ at: [u, v], high: 1.4 + random() * 1.7, tint: tint(0.95 + random() * 0.5, 1.1, 0.95) })
  }
  plant('birch', birch, 1)
  plant('olive', willow, 1)
  plant('bush', low, 1)
  // green behind the old wall, which is seen through its windows, and along the pavements
  plant('birch', Array.from({ length: 9 }, (_, i) => ({ at: [-25 + i * 6.3 + random() * 2, -71 - random() * 7] as const, high: 6.5 + random() * 2.5, tint: tint(1.1, 1.1, 0.8) })), 1)
  plant('bush', Array.from({ length: 16 }, (_, i) => ({ at: [-28 + i * 3.7 + random() * 2, -68 - random() * 3] as const, high: 1.5 + random() * 1.3 })), 1)
  plant('broad', [-96, -82, -68].map((u) => ({ at: [u, 80.4] as const, high: 8 + random() * 1.5, wide: 2.5, tint: tint(1.2, 1.15, 0.75) })), whole ? 2 : 1)
  plant('broad', Array.from({ length: 7 }, (_, i) => ({ at: [WEST - 7, 50 - i * 17] as const, high: 6.5 + random() * 1.5, wide: 2, tint: tint(1.2, 1.18, 0.74) })), whole ? 2 : 1)
}

export function street(work: Work) {
  road(work)
  arches(work)
  railway(work)
  scrub(work)
}
