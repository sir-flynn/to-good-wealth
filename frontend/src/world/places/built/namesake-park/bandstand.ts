import type { Point, Spot } from '../../kit/building/Faces'
import { soffit } from '../../kit/building/classical'
import type { Kit } from '../../kit/building/Kit'
import type { Work } from '../kind'
import { BAND, INK } from './measures'
import { ball, here, limb, many, placed, tube } from './parts'

const SIDES = 8
const { at: [U, V], floor: FLOOR, eaves: EAVES, side: SIDE } = BAND
/** From its middle to a corner, for so much to a side. */
const CORNER = 1 / Math.cos(Math.PI / SIDES)

/** A corner of an eight-sided ring whose sides are so far from its middle. The first side faces the gate, and the corners run clockwise seen from above. */
const corner = (i: number, side: number): Spot => {
  const a = (0.5 - i) / SIDES * Math.PI * 2
  return [U + Math.sin(a) * side * CORNER, V + Math.cos(a) * side * CORNER]
}
const ring = (side: number) => Array.from({ length: SIDES }, (_, i) => corner(i, side))

/** Three broad steps of stone all round, and before the gate and behind it a flight that one can walk up. */
function foot(k: Kit, y: number) {
  const rise = FLOOR / 3
  const wide = [SIDE + 1.15, SIDE + 0.72, SIDE + 0.3]
  wide.forEach((side, i) => {
    const [low, top] = [y + rise * i, y + rise * (i + 1)]
    k.sweep('ashlar', ring(side), [[0, i ? low - 0.02 : y - 0.4], [0, top - 0.1], [0.05, top - 0.08], [0.05, top], [-0.5, top]], i % 2 ? INK.blond : INK.red)
  })
  k.cap('planks', ring(SIDE), y + FLOOR + 0.012, '#a08563')
  for (const way of [1, -1]) for (let i = 0; i < 6; i++) { // the going of each step is 0.32
    const top = y + FLOOR * (6 - i) / 6 - 0.005
    const [near, far] = [V + way * (SIDE - 0.1), V + way * (SIDE + 0.32 * (i + 1))]
    k.box('ashlar', [U - 1.45, y - 0.3, Math.min(near, far)], [U + 1.45, top, Math.max(near, far)], i % 2 ? '#c5ad88' : '#bba179')
  }
  for (const way of [1, -1]) for (const side of [-1, 1]) k.box('ashlar', [U + side * 1.6 - 0.17, y - 0.3, Math.min(V + way * SIDE, V + way * (SIDE + 2.1))], [U + side * 1.6 + 0.17, y + 0.5, Math.max(V + way * SIDE, V + way * (SIDE + 2.1))], INK.red)
}

/** A slim column of cast iron on a taller foot, painted cream and wine red, with leaves about its head. */
function column(k: Parameters<Parameters<typeof many>[2]>[0], sides: number) {
  const high = EAVES - 0.1 - FLOOR
  k.lathe('enamel', 0, 0, [[0.24, 0], [0.24, 0.1], [0.2, 0.14], [0.17, 0.2], [0.17, 0.82], [0.2, 0.86], [0.2, 0.94], [0.12, 1]], '#6d2f2b', sides)
  k.lathe('enamel', 0, 0, [[0.115, 0.98], [0.1, 1.1], [0.088, 2.9], [0.13, 2.94], [0.13, 3], [0.09, 3.05], [0.1, 3.14], [0.19, 3.38], [0.2, 3.44], [0.13, 3.47], [0.12, high]], INK.cream, sides)
}

/** What hangs between two columns: a shallow arch with a ring and scrolls in each corner, and a band of small rings under the eaves. */
function bracket(k: Parameters<Parameters<typeof many>[2]>[0], long: number, whole: boolean) {
  const [top, half] = [EAVES - 0.14, long / 2]
  const iron = (line: Point[], r: number, sides = 4) => tube(k, 'enamel', line, r, INK.cream, sides)
  const arch = (x: number) => top - 0.34 - 1.0 * (Math.abs(x) / half) ** 2.6
  const steps = whole ? 16 : 8
  iron(Array.from({ length: steps + 1 }, (_, i): Point => {
    const x = -half + 2 * half * i / steps
    return [x, arch(x), 0]
  }), 0.032, whole ? 6 : 4)
  for (const h of [top, top - 0.28]) iron([[-half, h, 0], [half, h, 0]], 0.026)
  const n = whole ? 15 : 7
  for (let i = 0; i < n; i++) {
    const x = -half + 2 * half * (i + 0.5) / n
    if (whole) iron(Array.from({ length: 9 }, (_, j): Point => [x + Math.cos(j * Math.PI / 4) * 0.095, top - 0.14 + Math.sin(j * Math.PI / 4) * 0.115, 0]), 0.012, 3)
    else iron([[x, top, 0], [x, top - 0.28, 0]], 0.016, 3)
  }
  for (const s of [-1, 1]) {
    const curl = (x: number, y: number, r: number, from: number, to: number, pieces: number) => iron(Array.from({ length: pieces + 1 }, (_, j): Point => {
      const [t, a] = [j / pieces, from + (to - from) * j / pieces]
      return [s * (x + Math.cos(a) * r * (1 - 0.5 * t)), y + Math.sin(a) * r * (1 - 0.5 * t), 0]
    }), 0.016, 3)
    if (whole) {
      curl(half - 0.3, top - 0.58, 0.24, 0.4, 7.4, 14)
      curl(half - 0.72, top - 0.46, 0.13, 3.4, -3.4, 10)
      curl(half - 0.17, top - 0.95, 0.12, 1.6, 8, 10)
    } else for (const x of [0.28, 0.6]) iron([[s * (half - x), top - 0.28, 0], [s * (half - x), arch(half - x), 0]], 0.016, 3)
  }
}

/** A rail with turned bars under it, a metre high. */
function fence(k: Parameters<Parameters<typeof many>[2]>[0], long: number, whole: boolean) {
  const half = long / 2
  for (const [h, r] of [[0.96, 0.04], [0.14, 0.024], [0.78, 0.018]]) limb(k, 'enamel', [-half, h, 0], [half, h, 0], r, r, INK.cream, 5)
  const n = whole ? 17 : 9
  for (let i = 0; i < n; i++) {
    const x = -half + 2 * half * (i + 0.5) / n
    limb(k, 'enamel', [x, 0.14, 0], [x, 0.96, 0], 0.015, 0.015, INK.cream, 3)
    if (whole) limb(k, 'enamel', [x, 0.36, 0], [x, 0.56, 0], 0.032, 0.012, INK.cream, 4)
  }
}

/** The roof: green copper in two curves, with a fringe of cut iron at its eaves, a lantern open on all sides, and a spike. */
function roof(k: Kit, y: number, whole: boolean) {
  const e = y + EAVES
  const profile: [number, number][] = [[SIDE + 0.72, e + 0.1], [SIDE + 0.5, e + 0.2], [SIDE + 0.02, e + 0.36], [3.62, e + 0.66], [3.16, e + 1.12], [2.58, e + 1.56], [1.9, e + 1.92], [1.3, e + 2.2], [0.86, e + 2.5], [0.66, e + 2.78]]
  const skin = (line: readonly [number, number][], finish: string, colour: string) => k.sweep(finish, ring(1), line.map(([side, h]) => [side - 1, h] as const), colour)
  skin(profile, 'copper', INK.copper)
  skin([[SIDE + 0.3, e - 0.12], [SIDE + 0.78, e - 0.1], [SIDE + 0.84, e], [SIDE + 0.84, e + 0.1], [SIDE + 0.7, e + 0.12]], 'enamel', INK.cream) // the gutter
  soffit(k, 'planks', ring(SIDE + 0.5), e - 0.11, '#c9b48d')
  // the fringe: a row of pointed drops
  const drops = whole ? 20 : 10
  const edge = ring(SIDE + 0.79)
  edge.forEach((a, i) => {
    const b = edge[(i + 1) % SIDES]
    for (let n = 0; n < drops; n++) {
      const on = (t: number, h: number): Point => [a[0] + (b[0] - a[0]) * t, h, a[1] + (b[1] - a[1]) * t]
      const [t0, t1] = [n / drops, (n + 1) / drops]
      const tip = on((t0 + t1) / 2, e - 0.44)
      k.quad('lace', on(t1, e - 0.28), on(t0, e - 0.28), on(t0, e - 0.06), on(t1, e - 0.06), INK.cream)
      k.tri('lace', on(t1, e - 0.28), on(t0, e - 0.28), tip, INK.cream)
      k.quad('lace', on(t0, e - 0.28), on(t1, e - 0.28), on(t1, e - 0.06), on(t0, e - 0.06), '#b5ab90')
      k.tri('lace', on(t0, e - 0.28), on(t1, e - 0.28), tip, '#b5ab90')
    }
  })
  for (let i = 0; i < SIDES; i++) { // a roll of copper down every hip
    const line = (whole ? profile : profile.filter((_, n) => n % 3 === 0)).map(([side, h]): Point => {
      const [u, v] = corner(i, side)
      return [u, h + 0.015, v]
    })
    tube(k, 'copper', line, 0.05, '#658f80', whole ? 6 : 3)
    const [u, v] = corner(i, SIDE + 0.84)
    if (whole) k.lathe('enamel', u, v, [[0.07, e + 0.08], [0.03, e + 0.16], [0.075, e + 0.24], [0, e + 0.46]], INK.cream, 6)
  }
  const crown = e + 2.78
  for (let i = 0; i < SIDES; i++) {
    const [u, v] = corner(i, 0.52)
    limb(k, 'enamel', [u, crown - 0.02, v], [u, crown + 0.42, v], 0.03, 0.03, INK.cream, 4)
  }
  skin([[0.66, crown - 0.02], [0.02, crown + 0.04]], 'copper', INK.copper)
  soffit(k, 'copper', ring(0.72), crown + 0.395, '#4f6a60')
  skin([[0.4, crown + 0.38], [0.74, crown + 0.4], [0.72, crown + 0.46], [0.5, crown + 0.56], [0.3, crown + 0.76], [0.1, crown + 0.94]], 'copper', INK.copper)
  k.lathe('gilt', U, V, [[0.07, crown + 0.9], [0.13, crown + 0.98], [0.05, crown + 1.05], [0.03, crown + 1.1], [0.1, crown + 1.16], [0.02, crown + 1.24], [0, crown + 1.75]], '#c8a25a', 8)
}

/** An eight-sided bandstand of cast iron, of the kind that Glasgow's foundries sent to parks all over the world. */
export function bandstand(work: Work) {
  const { k, at, whole } = work
  const y = at(U, V)
  k.group = 'own bandstand'
  foot(k, y)
  roof(k, y, whole)
  const rim = SIDE - 0.22
  const sides = Array.from({ length: SIDES }, (_, i) => {
    const [a, b] = [corner(i, rim), corner(i + 1, rim)]
    return { at: [(a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2] as const, turn: Math.atan2(-(b[1] - a[1]), b[0] - a[0]), long: Math.hypot(b[0] - a[0], b[1] - a[1]) }
  })
  const long = sides[0].long
  many(work, 'own bandstand columns', (s) => column(s, whole ? 12 : 6), Array.from({ length: SIDES }, (_, i) => {
    const [u, v] = corner(i, rim)
    return { at: [u, y + FLOOR, v] as const }
  }))
  many(work, 'own bandstand brackets', (s) => bracket(s, long - 0.2, whole), sides)
  many(work, 'own bandstand fence', (s) => fence(s, long - 0.34, whole), sides.filter((_, i) => Math.abs(Math.sin(sides[i].turn)) > 0.1).map((each) => ({ ...each, at: [each.at[0], y + FLOOR, each.at[2]] as const })))
  // eight small lamps round the inside
  const bulbs = Array.from({ length: SIDES }, (_, i) => {
    const [u, v] = corner(i, rim - 0.5)
    return { at: [u, y + EAVES - 0.42, v] as const }
  })
  many(work, 'bandstand bulbs', (s) => {
    ball(s, 'glow', here, [0, 0, 0], [0.1, 0.12, 0.1], '#ffe2b0', 8, 5)
    s.lathe('iron', 0, 0, [[0.05, 0.1], [0.05, 0.18], [0.012, 0.2], [0.012, 0.32]], INK.iron, 5)
  }, bulbs, { casts: false })
  many(work, 'bandstand glints', (s) => s.quad('glint', [-1, -1, 0], [1, -1, 0], [1, 1, 0], [-1, 1, 0], '#ffb065'), bulbs.map((each) => ({ ...each, size: 0.62 })), { casts: false, receives: false })
  if (!whole) return
  // music stands and chairs, left from the afternoon
  k.group = 'own bandstand chairs'
  for (const turn of [-1.15, -0.4, 0.4, 1.15]) {
    const put = placed([U + Math.sin(turn + Math.PI) * 2.5, V + Math.cos(turn + Math.PI) * 2.5], y + FLOOR, turn)
    for (const x of [-0.2, 0.2]) for (const z of [-0.2, 0.2]) limb(k, 'iron', put(x, 0, z), put(x, z < 0 ? 0.9 : 0.45, z), 0.014, 0.014, INK.iron, 4)
    for (const [low, high, z0, z1] of [[0.44, 0.48, -0.22, 0.22], [0.68, 0.9, -0.22, -0.19]]) {
      const [a, b, c, d] = [put(-0.22, low, z1), put(0.22, low, z1), put(0.22, high, low > 0.5 ? z1 : z0), put(-0.22, high, low > 0.5 ? z1 : z0)]
      k.quad('boards', a, b, c, d, INK.oak)
      k.quad('boards', b, a, d, c, INK.oak)
    }
  }
}
