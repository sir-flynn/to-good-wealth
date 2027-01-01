import type { Point, Spot } from '../../kit/building/Faces'
import type { Kit } from '../../kit/building/Kit'
import { type Wall, wall } from '../../kit/building/Walls'
import { shapeOf, values } from '../../kit/shape'
import type { Work } from '../kind'
import { CASTLE, CHURCH, YELLOW } from './land'
import { towards } from './measures'

// What stands over the harbour: the striped church with its bell tower, the brown castle on the headland, and the yellow church on the saddle.

const [PALE, OCHRE, GREY, SLATE] = ['#e6d9bd', '#cf9f58', '#8f8b88', '#75777c']

/** A place of its own: s to the right and d forward, as somebody sees it who looks at its front. */
function frame([u, v]: Spot, bearing: number) {
  const [out, right] = [towards(bearing), towards(bearing - 90)]
  return (s: number, d: number): Spot => [u + right[0] * s + out[0] * d, v + right[1] * s + out[1] * d]
}
/** Walls round a box, the front first. Seen from above they run clockwise. */
const sides = (to: (s: number, d: number) => Spot, s0: number, s1: number, d0: number, d1: number): Wall[] =>
  [[to(s1, d1), to(s0, d1)], [to(s0, d1), to(s0, d0)], [to(s0, d0), to(s1, d0)], [to(s1, d0), to(s1, d1)]].map(([a, b]) => wall(a, b))

/** A round thing flat on a wall. */
function disc(k: Kit, W: Wall, s: number, y: number, r: number, out: number, colour: string, n = 20, finish = 'plain') {
  const at = (i: number): Point => W.at(s - Math.sin(i / n * Math.PI * 2) * r, y + Math.cos(i / n * Math.PI * 2) * r, out)
  for (let i = 0; i < n; i++) k.tri(finish, W.at(s, y, out), at(i + 1), at(i), colour)
}
/** An opening with a round head, painted dark, in a pale frame. */
function arched(k: Kit, W: Wall, s: number, w: number, foot: number, spring: number, colour = '#2b2521', rim: string | null = null, n = 8) {
  if (rim) arched(k, W, s, w + 0.34, foot, spring, rim, null, n)
  const out = rim ? 0.05 : 0.03
  k.face('plain', W, s - w / 2, s + w / 2, foot, spring, out, colour)
  const at = (i: number): Point => W.at(s - Math.cos(i / n * Math.PI) * w / 2, spring + Math.sin(i / n * Math.PI) * w / 2, out)
  for (let i = 0; i < n; i++) k.tri('plain', W.at(s, spring, out), at(i), at(i + 1), colour)
}

/** San Martino: a long nave behind a front in level stripes of ochre and grey. */
function church({ k, detail }: Work) {
  const fine = detail.mouldings
  const [at, y] = [CHURCH.at, CHURCH.y]
  const bearing = 180 + CHURCH.turn - 8
  const to = frame(at, bearing)
  k.group = 'own church'
  const [NAVE, AISLE, front, back] = [5.2, 8.5, 19, -21]
  const [low, lean, eaves, ridge] = [y + 6.6, y + 8.8, y + 12.4, y + 16.2]
  /** Half its breadth at a height. */
  const half = (h: number) => (h < low + 1.4 ? AISLE : h < eaves + 1.2 ? NAVE : Math.max(0, NAVE * (1 - (h - eaves - 1.2) / (ridge - eaves + 0.4))))
  const F = wall(to(AISLE, front), to(-AISLE, front))
  const course = fine ? 0.5 : 1
  for (let h = y - 1, i = 0; h < ridge + 1; h += course, i++) {
    const [w0, w1] = [half(h + 0.001), half(h + course)]
    const w = Math.max(w1, h + course > eaves + 1.2 ? w1 : Math.min(w0, w1))
    const [a, b] = [AISLE - (h < eaves + 1.2 ? w : w0), AISLE + (h < eaves + 1.2 ? w : w0)]
    const [c, d] = [AISLE - w, AISLE + w]
    k.quad('plain', F.at(b, h), F.at(a, h), F.at(c, h + course), F.at(d, h + course), i % 2 ? GREY : OCHRE)
  }
  // its edges, in pale stone
  for (const s of [0.3, AISLE * 2 - 0.3]) k.block('plain', F, s - 0.35, s + 0.35, y - 1, low + 1.3, 0, 0.18, PALE)
  for (const s of [AISLE - NAVE + 0.3, AISLE + NAVE - 0.3]) k.block('plain', F, s - 0.35, s + 0.35, y - 1, eaves + 1.2, 0, 0.2, PALE)
  k.block('plain', F, 0, AISLE * 2, low + 1.25, low + 1.6, -0.3, 0.3, PALE)
  k.block('plain', F, AISLE - NAVE, AISLE + NAVE, eaves + 1, eaves + 1.3, -0.3, 0.32, PALE)
  // the rose window, the great door, and steps
  disc(k, F, AISLE, eaves - 1.9, 1.95, 0.05, PALE)
  disc(k, F, AISLE, eaves - 1.9, 1.5, 0.08, '#2a2a30')
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI
    const [x, z] = [Math.cos(a) * 1.5, Math.sin(a) * 1.5]
    const [p, q] = [-Math.sin(a) * 0.06, Math.cos(a) * 0.06]
    k.quad('plain', F.at(AISLE + x - p, eaves - 1.9 + z - q, 0.1), F.at(AISLE - x - p, eaves - 1.9 - z - q, 0.1), F.at(AISLE - x + p, eaves - 1.9 - z + q, 0.1), F.at(AISLE + x + p, eaves - 1.9 + z + q, 0.1), PALE)
  }
  disc(k, F, AISLE, eaves - 1.9, 0.4, 0.12, PALE, 10)
  arched(k, F, AISLE, 2.5, y + 0.2, y + 3.7, '#4a3222', PALE, 12)
  for (const s of [1.9, AISLE * 2 - 1.9]) arched(k, F, s, 1.5, y + 0.2, y + 2.5, '#4a3222', PALE)
  for (let i = 0; i < 4; i++) k.block('plain', F, AISLE - 4 - i * 0.5, AISLE + 4 + i * 0.5, y - 1.2, y + 0.2 - i * 0.2, 0, 1.6 + i * 0.45, '#b9ae9a')
  // aisles, nave and roofs
  const slope = (s0: number, y0: number, s1: number, y1: number, side: number) => {
    const p = ([u, v]: Spot, h: number): Point => [u, h, v]
    const four = [p(to(side * s0, back - 0.4), y0), p(to(side * s0, front - 0.02), y0), p(to(side * s1, front - 0.02), y1), p(to(side * s1, back - 0.4), y1)]
    const [a, b, c, d] = side > 0 ? [four[1], four[0], four[3], four[2]] : four
    k.quad('slate', a, b, c, d, SLATE, [[40, 0], [0, 0], [0, Math.hypot(s1 - s0, y1 - y0)], [40, Math.hypot(s1 - s0, y1 - y0)]])
  }
  for (const side of [-1, 1]) {
    const lower = side > 0 ? wall(to(AISLE, back), to(AISLE, front)) : wall(to(-AISLE, front), to(-AISLE, back))
    const upper = side > 0 ? wall(to(NAVE, back), to(NAVE, front)) : wall(to(-NAVE, front), to(-NAVE, back))
    k.face('plaster', lower, 0, lower.length, y - 3, low, 0, '#dcb474')
    k.face('plaster', upper, 0, upper.length, low, eaves, 0, '#dfc08a')
    for (let i = 0; i < 6; i++) {
      const s = 3.4 + i * 6.6
      arched(k, upper, s, 1.2, eaves - 2.3, eaves - 1.1, '#31343a', PALE, 6)
      k.block('plain', lower, s + 3, s + 3.5, y - 3, low - 0.2, 0, 0.3, PALE)
    }
    k.block('plain', upper, 0, upper.length, eaves - 0.4, eaves, 0, 0.35, PALE)
    k.block('plain', lower, 0, lower.length, low - 0.35, low, 0, 0.3, PALE)
    slope(AISLE + 0.35, low, NAVE, lean, side)
    slope(NAVE + 0.4, eaves, 0, ridge, side)
  }
  const B = wall(to(-AISLE, back), to(AISLE, back))
  k.face('plaster', B, 0, B.length, y - 4, low, 0, '#d9b070')
  k.face('plaster', B, AISLE - NAVE, AISLE + NAVE, low, eaves, 0, '#d9b070')
  k.tri('plaster', B.at(AISLE + NAVE, eaves), B.at(AISLE - NAVE, eaves), B.at(AISLE, ridge), '#d9b070')
  tower(k, to, y, fine)
  // the terrace before it, with its wall
  const T = sides(to, -13, 21, -22, front + 12)
  for (const i of [0, 1, 3]) k.face('rubble', T[i], 0, T[i].length, y - 12, y + (i ? 0.1 : 0.9), 0, '#b5a88f')
  k.cap('pebbles', [to(-13, front + 12), to(-13, -22), to(21, -22), to(21, front + 12)], y + 0.03, '#a39a8a')
}

/** The bell tower, the only tall thing in the harbour: a plain shaft, arches in pairs for the bells, a clock under a scaled dome. */
function tower(k: Kit, to: (s: number, d: number) => Spot, y: number, fine: boolean) {
  const [s, d, r] = [13.6, -2, 2.5]
  const top = y + 20.2
  k.group = 'own bell tower'
  const walls = sides(to, s - r, s + r, d - r, d + r)
  const ledge = (h: number, out: number, tall: number, colour = PALE) => {
    for (const W of walls) k.block('plain', W, -out, W.length + out, h, h + tall, 0, out, colour)
  }
  for (const W of walls) {
    k.face('plaster', W, 0, W.length, y - 4, top, 0, PALE)
    for (const at of [0.35, W.length - 0.35]) k.block('plain', W, at - 0.35, at + 0.35, y - 4, top, 0, 0.1, '#dfcfae')
    for (const [foot, spring] of [[y + 11.6, y + 13.5], [y + 16.2, y + 18.3]]) {
      for (const at of [1.72, 3.28]) arched(k, W, at, 1.05, foot, spring, '#2c2723', '#cfa25e', fine ? 8 : 5)
      if (fine) for (const at of [1.72, 3.28]) k.block('plain', W, at - 0.52, at + 0.52, foot, foot + 0.75, 0.03, 0.09, '#d9ccb0') // a parapet under each bell
    }
    for (const h of [y + 3.4, y + 7.6]) k.face('plain', W, 2.3, 2.7, h, h + 1.3, 0.03, '#39322c')
  }
  ledge(y + 10.3, 0.16, 0.35, OCHRE)
  ledge(y + 15, 0.16, 0.32, OCHRE)
  ledge(top - 0.3, 0.42, 0.34)
  const [u, v] = to(s, d)
  k.cap('plain', [to(s - r, d + r), to(s - r, d - r), to(s + r, d - r), to(s + r, d + r)], top + 0.03, '#b9ab90')
  for (const W of walls) for (const at of [0.1, W.length - 0.1]) { // small urns on its corners
    const [a, b] = W.spot(at, -0.1)
    k.lathe('plain', a, b, [[0.24, top], [0.24, top + 0.35], [0.1, top + 0.45], [0.2, top + 0.8], [0, top + 1.25]], PALE, 6)
  }
  // eight sides with a clock on four, and the dome
  const eight = (radius: number) => Array.from({ length: 8 }, (_, i): Spot => {
    const a = -(i + 0.5) / 8 * Math.PI * 2
    return to(s + Math.sin(a) * radius, d + Math.cos(a) * radius)
  })
  const ring = eight(2.28)
  const drum = top + 4
  const rings = (finish: string, line: readonly Spot[], y0: number, y1: number, out: number, colour: string) => line.forEach((a, i) => {
    const W = wall(a, line[(i + 1) % 8])
    k.block(finish, W, -out * 0.4, W.length + out * 0.4, y0, y1, 0, out, colour)
  })
  // clockwise as seen from above, whichever way the church is turned
  const clockwise = ring.reduce((sum, [a, b], i) => sum + a * ring[(i + 1) % 8][1] - ring[(i + 1) % 8][0] * b, 0) > 0
  const round = clockwise ? ring : [...ring].reverse()
  round.forEach((a, i) => {
    const W = wall(a, round[(i + 1) % 8])
    k.face('plaster', W, 0, W.length, top, drum, 0, PALE)
    const faces = Math.max(...[0, 90, 180, 270].map((turn) => { const [p, q] = [to(0, 0), to(Math.sin(turn * Math.PI / 180), Math.cos(turn * Math.PI / 180))]; return W.facing[0] * (q[0] - p[0]) + W.facing[1] * (q[1] - p[1]) }))
    if (faces > 0.95) {
      disc(k, W, W.length / 2, top + 2.3, 0.78, 0.04, '#8d7a58', 16)
      disc(k, W, W.length / 2, top + 2.3, 0.68, 0.06, '#f0ead9', 16)
      k.face('plain', W, W.length / 2 - 0.04, W.length / 2 + 0.04, top + 2.3, top + 2.84, 0.08, '#1f1c1a')
      k.face('plain', W, W.length / 2, W.length / 2 + 0.4, top + 2.27, top + 2.35, 0.08, '#1f1c1a')
    } else arched(k, W, W.length / 2, 0.7, top + 1.2, top + 2.6, '#3a332c', '#cfa25e', 6)
  })
  rings('plain', round, drum - 0.25, drum + 0.1, 0.28, OCHRE)
  const scales = fine ? 9 : 5
  const dome = Array.from({ length: scales + 1 }, (_, i): [number, number] => [2.5 * Math.cos(i / scales * 1.36) ** 0.8, drum + 0.1 + 3.1 * Math.sin(i / scales * 1.5)])
  for (let i = 0; i < scales; i++) k.lathe('slate', u, v, [[dome[i][0], dome[i][1]], [dome[i + 1][0] + 0.07, dome[i + 1][1]]], i % 2 ? '#7b7d82' : '#6c6f75', fine ? 16 : 8)
  const tip = drum + 3.1
  k.lathe('plain', u, v, [[0.62, tip - 0.1], [0.55, tip + 0.9], [0.72, tip + 1], [0.05, tip + 1.9], [0.04, tip + 3.2], [0, tip + 3.3]], PALE, 8)
  const X = walls[0]
  const [a, b] = X.way
  k.quad('iron', [u + a * 0.45, tip + 2.65, v + b * 0.45], [u - a * 0.45, tip + 2.65, v - b * 0.45], [u - a * 0.45, tip + 2.75, v - b * 0.45], [u + a * 0.45, tip + 2.75, v + b * 0.45], '#3a3630')
}

/** A small brown castle: a wall, a low block with battlements, and one round tower. */
function castle({ k, at, detail }: Work) {
  const to = frame(CASTLE, 300)
  const y = at(...CASTLE)
  const BROWN = '#a98a68'
  k.group = 'own castle'
  const crown = (W: Wall, top: number, step = 1.5) => {
    const n = Math.round(W.length / step)
    for (let i = 0; i < n; i++) k.block('rubble', W, (i + 0.15) * W.length / n, (i + 0.7) * W.length / n, top, top + 0.95, -0.5, 0, BROWN)
  }
  const block = (s0: number, s1: number, d0: number, d1: number, top: number, foot = y - 9) => {
    for (const W of sides(to, s0, s1, d0, d1)) {
      k.face('rubble', W, 0, W.length, foot, top, 0, BROWN)
      crown(W, top)
      for (let i = 1; i < W.length / 4.4; i++) k.face('plain', W, i * 4.4 - 0.45, i * 4.4 + 0.45, top - 3.6, top - 1.9, 0.03, '#2b2622')
    }
    k.cap('rubble', [to(s0, d1), to(s0, d0), to(s1, d0), to(s1, d1)], top - 0.1, '#8d7355')
  }
  block(-12, 12, -8, 9, y + 2.6)
  block(-8, 7, -6, 5, y + 9.5)
  const [u, v] = to(9, 5)
  k.lathe('rubble', u, v, [[4.1, y - 9], [3.7, y + 2], [3.6, y + 11], [4, y + 11.6], [4, y + 12.6]], BROWN, detail.mouldings ? 18 : 10)
  k.cap('rubble', Array.from({ length: 10 }, (_, i): Spot => [u + Math.sin(i / 10 * 6.283) * 3.9, v + Math.cos(i / 10 * 6.283) * 3.9]), y + 12.2, '#8d7355')
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * Math.PI * 2
    k.box('rubble', [u + Math.sin(a) * 3.7 - 0.45, y + 12.5, v + Math.cos(a) * 3.7 - 0.45], [u + Math.sin(a) * 3.7 + 0.45, y + 13.5, v + Math.cos(a) * 3.7 + 0.45], BROWN)
  }
}

/** The bright yellow church on the saddle, with the sea on both sides. */
function yellow({ k, at }: Work) {
  const to = frame(YELLOW, 340)
  const y = at(...YELLOW)
  const [WALL, EDGE, half, eaves, ridge] = ['#e3b04b', '#ece4d2', 5, y + 8, y + 11]
  k.group = 'own yellow church'
  const [F, L, B, R] = sides(to, -half, half, -9, 9)
  for (const W of [F, L, B, R]) k.face('plaster', W, 0, W.length, y - 5, eaves, 0, WALL)
  for (const W of [F, B]) {
    k.tri('plaster', W.at(W.length, eaves), W.at(0, eaves), W.at(half, ridge), WALL)
    for (const side of [0, 1]) { // the white edge of its gable
      const [s0, s1] = side ? [W.length + 0.3, half] : [half, -0.3]
      const [y0, y1] = side ? [eaves - 0.2, ridge] : [ridge, eaves - 0.2]
      k.quad('plain', W.at(s0, y0, 0.1), W.at(s1, y1, 0.1), W.at(s1, y1 + 0.6, 0.1), W.at(s0, y0 + 0.6, 0.1), EDGE)
    }
    for (const s of [0.3, W.length - 0.3]) k.block('plain', W, s - 0.35, s + 0.35, y - 5, eaves, 0, 0.1, EDGE)
  }
  arched(k, F, half, 1.9, y, y + 2.7, '#5a3a26', EDGE)
  disc(k, F, half, y + 6.2, 0.95, 0.04, EDGE, 14)
  disc(k, F, half, y + 6.2, 0.7, 0.06, '#33363c', 14)
  const p = ([u, v]: Spot, h: number): Point => [u, h, v]
  k.quad('pantile', p(to(-half - 0.4, 9.2), eaves - 0.1), p(to(-half - 0.4, -9.2), eaves - 0.1), p(to(0, -9.2), ridge + 0.2), p(to(0, 9.2), ridge + 0.2), '#b08a68')
  k.quad('pantile', p(to(half + 0.4, -9.2), eaves - 0.1), p(to(half + 0.4, 9.2), eaves - 0.1), p(to(0, 9.2), ridge + 0.2), p(to(0, -9.2), ridge + 0.2), '#b08a68')
  for (const W of [L, R]) for (const s of [4, 9, 14]) arched(k, W, s, 1, y + 4, y + 5.6, '#33363c', EDGE, 6)
  // its little belfry
  for (const W of sides(to, 2.2, 4.4, -7.6, -5.4)) {
    k.face('plaster', W, 0, W.length, eaves, ridge + 3, 0, WALL)
    arched(k, W, W.length / 2, 0.9, ridge + 0.9, ridge + 1.9, '#33363c', EDGE, 6)
  }
  const [u, v] = to(3.3, -6.5)
  k.lathe('pantile', u, v, [[1.9, ridge + 3], [0, ridge + 4.6]], '#b08a68', 4)
}

/** The mountains over the gulf, drawn nearer and smaller than they are, in the blue of the air between. */
function far({ to }: Work) {
  const [position, normal, color, metres]: number[][] = [[], [], [], []]
  const range = (from: number, till: number, away: number, high: number, tone: readonly [number, number, number], seed: number) => {
    const n = 46
    const at = (i: number): [Spot, number] => {
      const t = i / n
      const b = towards(from + (till - from) * t)
      const up = high * (0.35 + 0.3 * Math.sin(t * 7 + seed) + 0.18 * Math.sin(t * 17 + seed * 3) + 0.09 * Math.sin(t * 41 + seed)) * Math.min(1, t * 6, (1 - t) * 5)
      return [[b[0] * away, b[1] * away], Math.max(2, up)]
    }
    for (let i = 0; i < n; i++) {
      const [[[a, b], h0], [[c, d], h1]] = [at(i), at(i + 1)]
      for (const [x, y, z] of [[a, -5, b], [c, h1, d], [c, -5, d], [a, -5, b], [a, h0, b], [c, h1, d]]) {
        position.push(x, y, z)
        normal.push(0, 1, 0)
        color.push(...tone)
        metres.push(0, y / high)
      }
    }
  }
  range(8, 112, 7600, 560, [0.3, 0.42, 0.56], 1.3)
  range(20, 96, 7000, 300, [0.22, 0.33, 0.45], 4.1)
  to.add(shapeOf({ position: values(position, 3), normal: values(normal, 3), color: values(color, 3), metres: values(metres, 2) }), { name: 'own far coast', frame: 'building', finish: 'farCoast' })
}

export function landmarks(work: Work) {
  church(work)
  castle(work)
  yellow(work)
  far(work)
}
