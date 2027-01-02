import type { Faces, Point, Spot } from '../../kit/building/Faces'
import { soffit } from '../../kit/building/classical'
import { offset } from '../../kit/building/Kit'
import { wall } from '../../kit/building/Walls'
import { alongLine } from '../../kit/land/rows'
import { chance } from '../../kit/random'
import { Color, PlaneGeometry } from 'three'
import type { Stand } from '../../kit/parts'
import { fromGeometry, shapeOf, values } from '../../kit/shape'
import type { Work } from '../kind'
import { BEACH, harbour, HARBOUR, QUAY, QUAYS, ROAD_TURN, road, sandAt, SEA, SECOND, SHADE, UNDER, WATERSIDE, WHITE } from './measures'
import { glass } from './palais'
import { glares, many, patches } from './square'
import { palms } from './trees'

// The sides towards the water: the long white terraces of the second block, the old harbour with its masts, the beach, and the old town on its hill.

/** The outline of one storey, its side to the sea bent outwards. */
function terrace(back: number): Spot[] {
  const { u0, u1, v0, v1 } = SECOND
  const N = 14
  const bow = Array.from({ length: N + 1 }, (_, i): Spot => {
    const t = i / N
    return [u0 + 15 + back - Math.sin(t * Math.PI) ** 0.8 * 13, v1 - back * 0.5 + (v0 + back * 0.5 - v1 + back * 0.5) * t]
  })
  return [[u1, v1 - back * 0.5], ...bow, [u1, v0 + back * 0.5]]
}

function second(work: Work) {
  const { k, whole } = work
  const { u0, u1, v0, v1, top } = SECOND
  k.group = WATERSIDE
  const high = top / 3
  for (let f = 0; f < 3; f++) {
    const y = f * high
    const outer = terrace(f * 9)
    const inner = offset(outer, -3.4)
    inner.forEach((a, i) => {
      const W = wall(a, inner[(i + 1) % inner.length])
      glass(k, W, 0, W.length, y, y + high - 0.5, { floor: y, colour: '#55808f', frames: whole ? 4.5 : 0 })
    })
    const roof = y + high
    // what lies over this storey: its slab, the white front of the terrace on it, and its underside
    const slab = f < 2 ? outer : offset(outer, -1.2)
    soffit(k, 'painted', slab, roof - 0.55, '#d6d1c6')
    k.sweep('clad', slab, [[0, roof - 0.55], [0, roof + 0.95], [-0.3, roof + 0.95], [-0.3, roof]], WHITE)
    k.cap('slabs', slab, roof + 0.01, f < 2 ? '#d4c9b3' : '#a8a297')
  }
  // on its roof a garden with a walk round it, rooms for its machines, and long skylights
  k.cap('concrete', [[-122, -44], [-122, -118], [-66, -118], [-66, -44]].toReversed() as unknown as Spot[], top + 0.06, '#8f8a80')
  for (const [a, b, c, d] of [[-118, -60, -98, -48], [-112, -114, -92, -100], [-80, -112, -68, -92]]) {
    k.box('clad', [a, top, b], [c, top + 2.6, d], SHADE)
    if (whole) for (let u = a + 1; u < c - 2; u += 2.8) k.box('steel', [u, top + 2.6, b + 1.5], [u + 1.7, top + 3.3, d - 1.5], '#8f9498')
  }
  for (const v of [-92, -84, -76, -68]) {
    k.box('clad', [-116, top, v - 1.5], [-76, top + 0.9, v + 1.5], WHITE, 't')
    k.quad('burning', [-116, top + 0.9, v + 1.5], [-76, top + 0.9, v + 1.5], [-76, top + 1.5, v], [-116, top + 1.5, v], '#5a4730')
    k.quad('burning', [-76, top + 0.9, v - 1.5], [-116, top + 0.9, v - 1.5], [-116, top + 1.5, v], [-76, top + 1.5, v], '#5a4730')
  }
  k.group = WATERSIDE
  for (let i = 0; i < 11; i++) { // lamps along the quay, between its palms
    const [u, v] = [u0 - 7.5, v1 - 2.5 - i * 11]
    if (i % (whole ? 1 : 2)) continue
    k.lathe('iron', u, v, [[0.13, 0], [0.05, 0.5], [0.05, 4.2]], '#2c3136', 6)
    if (whole || work.detail.shadows) work.lamps.push({ u, v, y: 4.4, round: true })
  }
  // it stands on a quay in the sea, with a walk round it
  k.group = WATERSIDE
  const quay: Spot[] = [[u1 + 2, v1 + 4], [u0 - 10, v1 + 4], [u0 - 10, v0 - 12], [u1 + 2, v0 - 12]]
  k.sweep('ashlar', quay, [[0, SEA - 5], [0, 0.05], [-0.6, 0.05]], '#b9ae98')
  k.cap('stones', quay, 0.02, '#cfc2a8')
  k.group = WATERSIDE
  alongLine(k, 'railing', [u1 + 2, v1 + 3.6, u0 - 9.6, v1 + 3.6, u0 - 9.6, v0 - 11.6, u1 + 2, v0 - 11.6], () => 0.02, { high: 1.05, thick: 0.04, colour: '#e0e1de', foot: 0, step: 30 })
  palms(work, Array.from({ length: 12 }, (_, i) => ({ at: [u0 - 5, v1 - 8 - i * 11], y: 0, high: 8.5 + (i * 1.3) % 2 })))
  const beds = Array.from({ length: whole ? 28 : 12 }, (_, i) => ({ at: terrace(2.2).slice(1, -1)[i % 15], f: i % 2 }))
  work.plant('bush', beds.map(({ at: [u, v], f }, i) => ({ at: [u + f * 9 + Math.sin(i * 9) * 1.1, v + Math.sin(i * 5) * 3.5] as const, y: (f + 1) * high - 0.1, high: 0.9 + (i % 3) * 0.25, wide: 0.9 })), 0)
}

/** A hull drawn from its bow to its stern, and what stands on it. Its bow is towards v. */
function hull(k: Faces, long: number, wide: number, high: number, colour: string) {
  const cuts = [[0.5, 0.02, 1.16], [0.43, 0.36, 1.1], [0.32, 0.7, 1.04], [0.1, 1, 0.97], [-0.3, 0.97, 0.95], [-0.5, 0.78, 0.97]].map(([t, w, h]) => ({ z: t * long, w: w * wide / 2, h: h * high }))
  /** The way the side faces at each cut: out, a little down, and forward where it narrows. */
  const ways = cuts.map((_, i): Point => {
    const [a, b] = [cuts[Math.max(0, i - 1)], cuts[Math.min(i + 1, cuts.length - 1)]]
    const [out, ahead] = [a.z - b.z, b.w - a.w]
    const l = Math.hypot(out, ahead, out * 0.3)
    return [out / l, -out * 0.3 / l, ahead / l]
  })
  for (let i = 0; i + 1 < cuts.length; i++) {
    const [a, b] = [cuts[i], cuts[i + 1]]
    for (const side of [-1, 1]) {
      const [p, q, r, s]: Point[] = [[side * a.w * 0.7, -0.3, a.z * 0.92], [side * b.w * 0.7, -0.3, b.z], [side * b.w, b.h, b.z], [side * a.w, a.h, a.z]]
      const [m, n]: Point[] = [ways[i], ways[i + 1]].map(([x, y, z]) => [side * x, y, z])
      if (side > 0) k.quad('gloss', p, q, r, s, colour, undefined, [m, n, n, m])
      else k.quad('gloss', q, p, s, r, colour, undefined, [n, m, m, n])
      if (long < 15) continue // a dark line along the water
      const low = (corner: Point, top: Point, t: number): Point => [corner[0] + (top[0] - corner[0]) * t + side * 0.02, corner[1] + (top[1] - corner[1]) * t, corner[2] + (top[2] - corner[2]) * t]
      const band: Point[] = [p, q, low(q, r, 0.24), low(p, s, 0.24)].map(([x, y, z], j) => (j < 2 ? [x + side * 0.02, y, z] : [x, y, z]))
      if (side > 0) k.quad('gloss', band[0], band[1], band[2], band[3], '#22344a', undefined, [m, n, n, m])
      else k.quad('gloss', band[1], band[0], band[3], band[2], '#22344a', undefined, [n, m, m, n])
    }
    k.quad('gloss', [-b.w, b.h, b.z], [-a.w, a.h, a.z], [a.w, a.h, a.z], [b.w, b.h, b.z], '#c9b08a')
  }
  const e = cuts[cuts.length - 1]
  k.quad('gloss', [e.w * 0.7, -0.3, e.z], [-e.w * 0.7, -0.3, e.z], [-e.w, e.h, e.z], [e.w, e.h, e.z], colour)
}
function sailing(colour: string) {
  return (k: Faces) => {
    hull(k, 11, 3.4, 1.2, colour)
    // a low cabin that narrows forward, with a dark window on either side, and the well behind it
    const [A, B]: [Point[], Point[]] = [[[-1, 1.08, -1.4], [1, 1.08, -1.4], [0.55, 1.12, 2.9], [-0.55, 1.12, 2.9]], [[-0.85, 1.62, -1.4], [0.85, 1.62, -1.4], [0.42, 1.4, 2.5], [-0.42, 1.4, 2.5]]]
    for (const i of [0, 1, 2, 3]) k.quad('gloss', A[(i + 1) % 4], A[i], B[i], B[(i + 1) % 4], i ? '#e6e4de' : '#3a2f26')
    k.quad('gloss', B[3], B[2], B[1], B[0], '#dcd9d0')
    for (const side of [-1, 1]) {
      const [p, q, r, s]: Point[] = [[side * 0.97, 1.24, -1], [side * 0.72, 1.26, 1.3], [side * 0.66, 1.38, 1.3], [side * 0.9, 1.48, -1]]
      if (side > 0) k.quad('burning', p, q, r, s, '#9a6636')
      else k.quad('burning', q, p, s, r, '#9a6636')
    }
    k.quad('boards', [-0.8, 1.17, -1.4], [-0.8, 1.17, -4.4], [0.8, 1.17, -4.4], [0.8, 1.17, -1.4], '#8a6a48')
    k.lathe('gloss', 0, 1, [[0.075, 1], [0.07, 9], [0.045, 15.5]], '#d9dadb', 5)
    k.box('canvas', [-0.13, 2.25, -3.9], [0.13, 2.6, 1], colour === '#27405f' ? '#e4e0d6' : '#31517a', '') // its sail, rolled up on the boom
    for (const y of [6.4, 10.8]) k.box('gloss', [-0.8, y, 0.97], [0.8, y + 0.04, 1.03], '#d9dadb', '')
    for (const [z, foot] of [[5.5, 1.35], [-5.3, 1.2]]) for (const way of [1, -1]) k.quad('gloss', [way * 0.014, foot, z], [-way * 0.014, foot, z], [-way * 0.014, 15.3, 1], [way * 0.014, 15.3, 1], '#8f9498')
  }
}
/** One storey of a yacht: its sides lean in and its front leans back, with a dark band of glass round it and a roof that reaches aft over an open deck. */
function storey(k: Faces, half: number, y0: number, y1: number, z0: number, z1: number, rake: number, lit: string) {
  const HULL = '#e9e6de'
  const ring = (y: number, out = 0): Point[] => {
    const t = (y - y0) / (y1 - y0)
    const w = half - t * 0.22 + out
    return [[-w, y, z0 - out], [w, y, z0 - out], [w, y, z1 - rake * t + out], [-w, y, z1 - rake * t + out]]
  }
  const round = (finish: string, from: number, to: number, out: number, colour: string, sides = [0, 1, 2, 3]) => {
    const [low, high] = [ring(from, out), ring(to, out)]
    for (const i of sides) k.quad(finish, low[(i + 1) % 4], low[i], high[i], high[(i + 1) % 4], colour)
  }
  round('gloss', y0, y1, 0, HULL)
  round('gloss', y0 + (y1 - y0) * 0.36, y0 + (y1 - y0) * 0.8, 0.02, '#1a222b', [1, 2, 3])
  round('burning', y0 + (y1 - y0) * 0.44, y0 + (y1 - y0) * 0.72, 0.035, lit, [1, 3])
  round('burning', y0 + (y1 - y0) * 0.1, y0 + (y1 - y0) * 0.85, 0.02, '#c98a4c', [0])
  const w = half - 0.1
  k.box('gloss', [-w, y1, z0 - 2.1], [w, y1 + 0.13, z1 - rake], HULL, '')
}
function motor(k: Faces) {
  hull(k, 21, 5.4, 2.3, '#e9e6de')
  storey(k, 2.15, 2.15, 4.1, -6, 5, 2.6, '#8a5b30')
  storey(k, 1.75, 4.23, 5.9, -4.2, 1.8, 1.7, '#5f4126')
  k.box('gloss', [-1.1, 6, -3], [1.1, 6.14, -0.6], '#e9e6de', '')
  for (const x of [-0.85, 0.75]) k.box('gloss', [x, 5.9, -2.4], [x + 0.1, 7.6, -1.9], '#d5d3cc', '')
  k.box('gloss', [-0.9, 7.4, -2.5], [0.9, 7.55, -1.8], '#d5d3cc', '')
}

/** The basin to the west, a few metres lower than the square. */
function oldHarbour(work: Work) {
  const { k, at, lamps, whole, detail } = work
  const lights: Stand[] = []
  const [WARM, PALE] = [new Color('#ffb066'), new Color('#ffe9cf')]
  /** A small light, and the streak it makes in the water under it. */
  const light = (u: number, y: number, v: number, size: number, colour: Color, wet = true) => {
    lights.push({ at: [u, y, v], size: [size, size * 2, size], colour })
    if (wet) streaks.push({ at: [u, SEA + 0.06, v], size: [1, Math.max(1.5, y - SEA), 1], colour })
  }
  const [streaks, dry]: [Stand[], Parameters<typeof patches>[3][number][]] = [[], []]
  k.group = WATERSIDE
  const edge: Spot[] = [harbour(0, 0), ...QUAYS]
  k.cap('stones', [...UNDER, ...edge], QUAY + 0.03, '#b7ab95')
  alongLine(k, 'ashlar', UNDER.flat(), () => QUAY, { high: 0.1 - QUAY, thick: 1, colour: '#b9ae98', foot: 1, step: 60 }) // the wall that holds the square
  alongLine(k, 'ashlar', edge.flat(), () => QUAY, { high: 0.16, thick: 1, colour: '#cfc6b4', foot: 4, step: 60 })
  const way = Math.atan2(0.492, -0.87) // along its quay
  const random = chance(9)
  const [sails, others, motors]: { at: Point; turn: number; size: number }[][] = [[], [], []]
  for (let row = 0; row < 5; row++) {
    const a = 34 + row * 44
    const line = [harbour(a, 2), harbour(a, 122)]
    alongLine(k, 'boards', line.flat(), () => SEA + 0.5, { high: 0.25, thick: 2.2, colour: '#a89578', foot: 0.9, step: 130 })
    for (let b = 12; b < 122; b += whole ? 7 : work.detail.shadows ? 16 : 30) for (const side of [-1, 1]) {
      if (random() < 0.16) continue
      const big = random() < 0.22
      const [u, v] = harbour(a + side * (big ? 11.5 : 7.6), b + random())
      const boat = { at: [u, SEA, v] as Point, turn: way + (side > 0 ? 0 : Math.PI), size: 0.8 + random() * 0.55 }
      ;(big ? motors : random() < 0.7 ? sails : others).push(boat)
      if (big) b += 2
      if (big) light(u, SEA + 5.5 * boat.size, v, 0.7, WARM)
      else if (b % 2 < 1 || !whole) light(u + Math.sin(boat.turn) * boat.size, SEA + 15.6 * boat.size, v + Math.cos(boat.turn) * boat.size, 0.28, PALE, false)
    }
  }
  for (let i = 0; i < 6; i++) { // larger ones with their sterns to the quay
    const [u, v, size] = [70 + i * 15, -131 + i * 1.5, 1.2 + random() * 0.35]
    motors.push({ at: [u, SEA, v], turn: Math.PI + 0.1, size })
    light(u, SEA + 4.6 * size, v + 8, 0.9, WARM)
  }
  // small ones with their bows to the quay behind the Palais, and the rings they are tied to
  const [[p0, q0], [p1, q1]] = QUAYS
  const long = Math.hypot(p1 - p0, q1 - q0)
  const along = (d: number, out: number): Spot => [p0 + (p1 - p0) * d / long + (q0 - q1) / long * out, q0 + (q1 - q0) * d / long + (p1 - p0) / long * out]
  const facing = Math.atan2(q1 - q0, p0 - p1)
  for (let d = 5; d < long; d += whole ? 4.6 : detail.shadows ? 9.2 : 18.4) {
    const [u, v] = along(d, -0.55)
    k.lathe('iron', u, v, [[0.15, QUAY], [0.1, QUAY + 0.1], [0.09, QUAY + 0.3], [0.15, QUAY + 0.36], [0.02, QUAY + 0.42]], '#22262b', whole ? 10 : 6)
    if (d > 50 && d < 74) continue // where one looks out over the water
    const [[a, b], size] = [along(d, 7.4), 0.95 + random() * 0.2]
    ;(d % 3 < 2 ? sails : others).push({ at: [a, SEA, b], turn: facing, size })
    light(a + Math.sin(facing) * size, SEA + 15.6 * size, b + Math.cos(facing) * size, 0.28, PALE, false)
  }
  // and the largest at anchor in the bay, wherever that is water
  for (const [a, b, size, turn] of [[150, 196, 1.5, 0.9], [285, 215, 2, 1.7], [60, 262, 1.9, 2.2], [215, 330, 2.4, 1.2], [-40, 330, 2.2, 0.4]]) {
    const [u, v] = harbour(a, b)
    if (at(u, v) > SEA - 0.5) continue
    motors.push({ at: [u, SEA, v], turn, size })
    for (const along of [-7, 0, 7]) light(u + Math.sin(turn) * along * size, SEA + (along ? 3 : 7.6) * size, v + Math.cos(turn) * along * size, 1, along ? WARM : PALE)
  }
  many(work, 'white sailing boat', sailing('#e9e6de'), sails)
  many(work, 'blue sailing boat', sailing('#27405f'), others)
  many(work, 'motor yacht', motor, motors)
  k.group = WATERSIDE
  // the quay on the far side, under the old town
  alongLine(k, 'ashlar', [...harbour(HARBOUR.long + 1, 0), ...harbour(HARBOUR.long + 1, HARBOUR.wide)], () => QUAY, { high: 0.5, thick: 1.4, colour: '#cfc6b4', foot: 4, step: 60 })
  for (let i = 0; i < 8; i += whole ? 1 : 2) {
    const [u, v] = i < 4 ? [72 + i * 24, -117.5 + i * 1.3] : [46 - (i - 4) * 20, -128 - (i - 4) * 11.5]
    k.lathe('iron', u, v, [[0.13, QUAY], [0.05, QUAY + 0.5], [0.05, QUAY + 4.2]], '#2c3136', 6)
    if (whole || detail.shadows) lamps.push({ u, v, y: QUAY + 4.4, round: true })
    light(u, QUAY + 4.4, v, 1, WARM)
    dry.push({ at: [u, QUAY + 0.06, v], half: 9, long: 18, strong: 0.75, colour: [1, 0.58, 0.28] })
  }
  patches(work, 'own light on quays', 'pooled', dry)
  // lamps on the quay under the old town, in its streets, and on the hills behind, where windows come on one by one
  for (let a = 8; a < HARBOUR.long; a += whole ? 13 : 30) {
    const [u, v] = harbour(a, -3)
    light(u, QUAY + 4.6, v, 1.1, WARM)
  }
  for (let i = 0; i < (whole ? 26 : 9); i++) {
    const [u, v] = harbour(HARBOUR.long + 4 + random() * 3, 4 + i * (whole ? 6.4 : 18))
    light(u, Math.max(at(u, v), QUAY) + 4.4, v, 1.1, WARM)
  }
  for (let i = 0; i < (whole ? 420 : detail.shadows ? 150 : 90); i++) {
    const [a, r] = [(random() * 190 - 20) * Math.PI / 180, 620 + random() ** 1.4 * 2600]
    const [u, v] = [Math.sin(a) * r, -Math.cos(a) * r]
    const y = at(u, v)
    if (y > SEA + 9) light(u, y + 4 + random() * 4, v, 0.9, random() < 0.75 ? WARM : PALE, false)
  }
  glares(work, lights)
  work.to.crowd(work.to.shape('glint', () => fromGeometry(new PlaneGeometry(2, 2), ['position'])), streaks, { name: 'glints in the water', frame: 'building', finish: 'glints' })
}

/** Sand that runs down into the water, with rows of parasols, and two jetties. */
function beach(work: Work) {
  const { k, whole } = work
  k.group = WATERSIDE
  // the map's own ground is too coarse for it. Its finish makes it dry and trodden, and dark where the sea has been
  const ROWS = [BEACH.top, -56, -68, BEACH.dry, -88, -95, -101, -106, BEACH.wet, -115, -122]
  const from = (t: number) => (SECOND.v1 + 4.2 - 7 - 0.682 * t) / 0.731 // where the quay stands in it
  const N = whole ? 42 : 12
  for (let i = 0; i + 1 < ROWS.length; i++) for (let n = 0; n < N; n++) {
    const spot = (t: number, along: number): Point => {
      const s = from(t) + (BEACH.end - 45 - from(t)) * along / N
      const [u, v] = road(s, t)
      return [u, sandAt(t, s), v]
    }
    const [t0, t1] = [ROWS[i], ROWS[i + 1]]
    k.quad('sand', spot(t1, n), spot(t1, n + 1), spot(t0, n + 1), spot(t0, n), '#e6d2a6')
  }
  // the promenade ends in a wall with a kerb, and steps go down along it
  alongLine(k, 'ashlar', [...road(from(BEACH.top), BEACH.top), ...road(BEACH.end - 30, BEACH.top)], () => -BEACH.high, { high: BEACH.high + 0.12, thick: 0.9, colour: '#cbbd9f', foot: 1.2, step: 60 })
  const [NEAR_END, FAR_END] = [from(BEACH.top + 10), BEACH.end - 30]
  k.cap('stones', [road(NEAR_END, BEACH.top + 10), road(from(BEACH.top), BEACH.top), road(FAR_END, BEACH.top), road(FAR_END, BEACH.top + 10)], 0.03, '#cfc2a8')
  for (const s of [50, 122]) for (let i = 0; i < 22; i++) {
    const y = -(i + 1) * BEACH.high / 22
    const at = (along: number, t: number, high: number): Point => {
      const [u, v] = road(s + (i + along) * 0.34, t)
      return [u, high, v]
    }
    const [IN, OUT, LOW] = [BEACH.top - 0.4, BEACH.top - 2.8, -BEACH.high - 0.6]
    k.quad('ashlar', at(0, OUT, y), at(1, OUT, y), at(1, IN, y), at(0, IN, y), '#d8ccb2')
    k.quad('ashlar', at(0, OUT, LOW), at(1, OUT, LOW), at(1, OUT, y), at(0, OUT, y), '#c4b798')
    k.quad('ashlar', at(1, OUT, y - 0.2), at(1, IN, y - 0.2), at(1, IN, y), at(1, OUT, y), '#a99d84')
  }
  const PALE = ['#ece6d8', '#3f6f8f']
  const lanterns: Stand[] = []
  const parasol = (colour: string) => (k: Faces) => {
    k.lathe('canvas', 0, 0, [[1.35, 2], [0.7, 2.3], [0.02, 2.42]], colour, 8)
    k.box('gloss', [-0.02, 0, -0.02], [0.02, 2.4, 0.02], '#e6e4de')
  }
  const lounger = (k: Faces) => {
    k.box('canvas', [-0.33, 0.28, -0.5], [0.33, 0.36, 1], '#e9e4d8', '')
    k.quad('canvas', [-0.33, 0.3, -0.5], [0.33, 0.3, -0.5], [0.33, 0.72, -1], [-0.33, 0.72, -1], '#e9e4d8')
  }
  const [spots, beds]: { at: Point; turn: number; i: number }[][] = [[], []]
  const apart = whole ? 4 : 9
  for (let row = 0; row < 5; row++) for (let n = 0; n < (whole ? 30 : work.detail.shadows ? 11 : 7); n++) {
    const on = (s: number, t: number, up: number): Point => {
      const [u, v] = road((whole ? 60 : 66) + n * apart + s, t - row * 4.8)
      return [u, sandAt(t - row * 4.8) + up, v]
    }
    spots.push({ at: on(0, -54, 0), turn: 0, i: Math.floor(n / 6) % 2 })
    if ((n + row) % 3 === 0) lanterns.push({ at: on(0, -54, 2), size: [0.8, 1.6, 0.8], colour: new Color('#ffb066') })
    for (const side of [-0.95, 0.95]) beds.push({ at: on(side, -55.2, 0), turn: ROAD_TURN - Math.PI / 2, i: row })
  }
  for (const i of [0, 1]) many(work, `parasol ${i}`, parasol(PALE[i]), spots.filter((each) => each.i === i), 'garden things')
  if (whole) many(work, 'lounger', lounger, beds, 'garden things')
  glares(work, lanterns)
  k.group = WATERSIDE
  for (const s of [102, 168]) {
    alongLine(k, 'boards', [...road(s, -96), ...road(s, -128)], () => SEA + 1.2, { high: 0.2, thick: 4, colour: '#b7a688', foot: 0.3, step: 60 })
    for (let t = -106; t > -128; t -= 7) for (const e of [-1.6, 1.6]) {
      const [u, v] = road(s + e, t)
      k.box('boards', [u - 0.12, SEA - 3, v - 0.12], [u + 0.12, SEA + 1.2, v + 0.12], '#8d7c62')
    }
  }
}

/** The square tower on the hill, and the plain church beside it. */
function oldTown({ k, at, whole }: Work) {
  k.group = WATERSIDE
  const [u, v]: Spot = [244, -541]
  const y = at(u, v)
  const STONE = '#d9c8a6'
  k.box('ashlar', [u - 4, y - 6, v - 4], [u + 4, y + 21, v + 4], STONE)
  for (let i = 0; i < 4; i++) for (const [a, b] of [[-4 + i * 2.3, -4], [-4 + i * 2.3, 3.1], [-4, -4 + i * 2.3], [3.1, -4 + i * 2.3]]) k.box('ashlar', [u + a, y + 21, v + b], [u + a + 1, y + 22.3, v + b + 1], STONE)
  const [p, q] = [u - 24, v + 9]
  k.box('ashlar', [p - 15, y - 8, q - 6], [p + 15, y + 11, q + 6], '#dccaa8')
  k.quad('pantile', [p - 15.5, y + 11, q + 6.5], [p + 15.5, y + 11, q + 6.5], [p + 15.5, y + 15, q], [p - 15.5, y + 15, q], '#a8694a')
  k.quad('pantile', [p + 15.5, y + 11, q - 6.5], [p - 15.5, y + 11, q - 6.5], [p - 15.5, y + 15, q], [p + 15.5, y + 15, q], '#a8694a')
  for (const side of [-1, 1]) k.tri('ashlar', [p + side * 15, y + 11, q + side * 6], [p + side * 15, y + 11, q - side * 6], [p + side * 15, y + 15, q], '#dccaa8')
  k.box('ashlar', [p - 15, y + 8, q - 2], [p - 11, y + 20, q + 2], '#d4c19d')
  if (whole) for (const s of [-9, -3, 3, 9]) k.box('lead', [p + s - 0.6, y + 4, q + 6], [p + s + 0.6, y + 8, q + 6.05], '#2b2a2c')
}

/** The last light of the day, on a wall of air far out over the hills. It runs from the south-west round to the north. */
function west({ to }: Work) {
  const [position, across]: number[][] = [[], []]
  const [N, FAR, HIGH] = [24, 17000, 5200]
  const at = (i: number, up: number) => {
    const a = (62 - (205 + i / N * 165)) * Math.PI / 180
    position.push(Math.sin(a) * FAR, up * HIGH - 300, Math.cos(a) * FAR)
    across.push(i / N, up)
  }
  for (let i = 0; i < N; i++) for (const [n, up] of [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]]) at(i + n, up)
  to.add(shapeOf({ position: values(position, 3), across: values(across, 2) }), { name: 'own afterglow', frame: 'building', finish: 'afterglow' })
}

export function shore(work: Work) {
  west(work)
  second(work)
  oldHarbour(work)
  beach(work)
  oldTown(work)
}
