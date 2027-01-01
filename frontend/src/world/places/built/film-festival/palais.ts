import { soffit } from '../../kit/building/classical'
import type { Point, Spot } from '../../kit/building/Faces'
import { type Kit, offset } from '../../kit/building/Kit'
import { type Wall, wall } from '../../kit/building/Walls'
import { rect } from '../curves'
import type { Work } from '../kind'
import { sitter } from './film'
import { BLOCK, BOX, DARK, DOORS, FOOT, FRONT, GLASS_TOP, HEAD, LANDING, LEFT, MOUTH, NEAR, PROW, RED, REST, RIGHT, SCREEN, SHADE, STEEL, STEPS, WHITE } from './measures'

const [BLUE, CLEAR, DEEP, GRAVEL] = ['#4f7d92', '#7d99a0', '#2c4653', '#a8a297']
const BOARD = '#1d2542'

/** Panes before lit rooms. Their floors are counted from `floor`, and thin frames stand before them where there is room. */
export function glass(k: Kit, W: Wall, s0: number, s1: number, y0: number, y1: number, { out = 0, colour = BLUE, floor = 0, frames = 0, lean = 0 } = {}) {
  const at = (s: number, y: number, o = 0) => W.at(s, y, out + o + lean * (y - y0) / (y1 - y0))
  const m = (s: number, y: number): Spot => [W.length - s, y - floor]
  k.quad('rooms', at(s1, y0), at(s0, y0), at(s0, y1), at(s1, y1), colour, [m(s1, y0), m(s0, y0), m(s0, y1), m(s1, y1)])
  if (!frames || !k.fine) return
  const n = Math.max(1, Math.round((s1 - s0) / frames))
  for (let i = 0; i <= n; i++) { // a fin before every joint
    const s = s0 + (s1 - s0) * i / n
    const [a, b, d] = [Math.max(s0, s - 0.03), Math.min(s1, s + 0.03), 0.16]
    k.quad('steel', at(b, y0, d), at(a, y0, d), at(a, y1, d), at(b, y1, d), '#3b4146')
    k.quad('steel', at(a, y0, d), at(a, y0), at(a, y1), at(a, y1, d), '#2c3135')
    k.quad('steel', at(b, y0), at(b, y0, d), at(b, y1, d), at(b, y1), '#2c3135')
  }
}

/** A wall's top, seen from the roof behind it as well. */
export function rim(k: Kit, finish: string, line: readonly Spot[], y0: number, y1: number, colour: string, closed = false, out = 0.25) {
  k.sweep(finish, line, [[0, y0], [out, y0], [out, y1], [-0.35, y1], [-0.35, y0 - 0.5]], colour, closed)
}

/** How high the steps are so far out from the front, and half their width. */
const treads = () => {
  const list: { v0: number; v1: number; y: number }[] = []
  let v = HEAD
  for (let i = STEPS.count - 1; i >= 1; i--) { // from the top down; the last of them is the landing
    const deep = STEPS.tread * (REST.includes(i) ? 2 : 1)
    list.push({ v0: v, v1: v + deep, y: i * STEPS.rise })
    v += deep
  }
  return list
}
const halfAt = (v: number) => STEPS.top + (STEPS.foot - STEPS.top) * (v - HEAD) / (FOOT - HEAD)

/** Twenty-four red steps, the landing, and the white walls on both sides. */
function steps(work: Work) {
  const { k } = work
  k.group = NEAR
  const all = treads()
  for (const { v0, v1, y } of all) {
    const [a, b] = [halfAt(v0), halfAt(v1)]
    k.quad('carpet', [-b, y, v1], [b, y, v1], [a, y, v0], [-a, y, v0], RED)
    k.quad('carpet', [-a, y, v0], [a, y, v0], [a, y + STEPS.rise, v0], [-a, y + STEPS.rise, v0], '#3c0509')
  }
  const last = all[all.length - 1]
  k.quad('carpet', [-halfAt(last.v1), 0, last.v1], [halfAt(last.v1), 0, last.v1], [halfAt(last.v1), STEPS.rise, last.v1], [-halfAt(last.v1), STEPS.rise, last.v1], '#3c0509')
  k.cap('carpet', rect(-STEPS.top, DOORS, STEPS.top, HEAD), LANDING, RED)
  for (const side of [-1, 1]) k.cap('slabs', rect(Math.min(side * STEPS.top, side * MOUTH), DOORS, Math.max(side * STEPS.top, side * MOUTH), HEAD), LANDING - 0.005, '#d8cdb8')

  const mid = all[11]
  const line: [v: number, y: number][] = [[FOOT + 0.3, 1.12], [mid.v1, mid.y + 1.12], [mid.v0 - 0.9, mid.y + 1.12], [HEAD - 0.1, LANDING + 1.05], [HEAD - 0.5, LANDING + 1.05]]
  for (const side of [-1, 1]) {
    const face = (v: number, out: number) => side * (halfAt(Math.min(FOOT, Math.max(HEAD, v))) + out)
    for (let i = 0; i + 1 < line.length; i++) {
      const [[v0, y0], [v1, y1]] = [line[i], line[i + 1]]
      for (const out of [0, 0.5]) {
        const a: Point = [face(v0, out), -0.3, v0]
        const b: Point = [face(v1, out), -0.3, v1]
        const [c, d]: [Point, Point] = [[b[0], y1, v1], [a[0], y0, v0]]
        if ((side > 0) === (out > 0)) k.quad('clad', a, b, c, d, WHITE)
        else k.quad('clad', b, a, d, c, WHITE)
      }
      const [p, q, r, s]: Point[] = [[face(v0, 0), y0, v0], [face(v0, 0.5), y0, v0], [face(v1, 0.5), y1, v1], [face(v1, 0), y1, v1]]
      if (side > 0) k.quad('clad', p, q, r, s, WHITE)
      else k.quad('clad', q, p, s, r, WHITE)
    }
    const [u, v] = [side * (STEPS.foot + 0.28), FOOT + 0.55]
    k.box('clad', [u - 0.52, -0.2, v - 0.52], [u + 0.52, 1.3, v + 0.52], WHITE)
    k.box('clad', [u - 0.6, 1.3, v - 0.6], [u + 0.6, 1.4, v + 0.6], WHITE, '')
    // small lamps low in the walls, each over a step
    for (let i = 1; i < all.length; i += 3) {
      const { v0, v1, y } = all[i]
      const [m, f] = [(v0 + v1) / 2, 0.012]
      const u0 = side * (halfAt(m) - f)
      const [a, b]: [Point, Point] = [[u0, y + 0.34, m - 0.13], [u0, y + 0.34, m + 0.13]]
      const [c, d]: [Point, Point] = [[u0, y + 0.46, m + 0.13], [u0, y + 0.46, m - 0.13]]
      if (side < 0) k.quad('burning', b, a, d, c, '#ffe2b8')
      else k.quad('burning', a, b, c, d, '#ffe2b8')
    }
    // from the steps to the glass: the white front of the landing, its wall, and its end
    const [near, far] = [side * (STEPS.top + 0.5), side * MOUTH]
    const W = side > 0 ? wall([far, HEAD], [near, HEAD]) : wall([near, HEAD], [far, HEAD])
    k.face('clad', W, 0, W.length, -0.3, LANDING, 0, WHITE)
    k.block('clad', W, 0, W.length, LANDING - 0.02, LANDING + 1.05, -0.35, 0, WHITE)
    k.block('clad', W, 0, W.length, 1.9, 2.02, 0, 0.05, SHADE)
    const E = side > 0 ? wall([far, FRONT], [far, HEAD]) : wall([far, HEAD], [far, FRONT])
    k.face('clad', E, 0, E.length, -0.3, LANDING, 0, WHITE)
    k.block('clad', E, 0, E.length, LANDING - 0.02, LANDING + 1.05, -0.35, 0, WHITE)
  }
}

/** The doors at the head of the steps, six pairs of clear glass in a dark blue frame that rises over them as a plain board. */
function doors({ k }: Work) {
  k.group = NEAR
  const W = wall([MOUTH + 2.5, DOORS], [-MOUTH - 2.5, DOORS])
  const middle = W.length / 2
  const [y, top, lid] = [LANDING, LANDING + 2.6, 8.05]
  glass(k, W, middle - 4.5, middle + 4.5, y, top, { floor: y, colour: CLEAR })
  for (const side of [-1, 1]) {
    const [a, b] = [middle + side * 5, middle + side * 8].sort((p, q) => p - q)
    glass(k, W, a, b, y, top + 0.5, { floor: y, colour: CLEAR, frames: 1.5 })
    k.face('clad', W, a, b, top + 0.5, lid, 0, WHITE)
    const [c, d] = side < 0 ? [0, middle - 8] : [middle + 8, W.length]
    k.face('clad', W, c, d, y, lid, 0, WHITE)
  }
  // the frame of the doors, and the board over them
  for (const s of [middle - 5, middle + 4.5]) k.block('painted', W, s, s + 0.5, y, top, -0.05, 0.3, BOARD)
  k.block('painted', W, middle - 5, middle + 5, top, lid, -0.05, 0.3, BOARD)
  k.block('burning', W, middle - 4.4, middle + 4.4, top - 0.06, top, 0.1, 0.24, '#ffdca8')
  for (let i = 0; i <= 6; i++) { // posts between the pairs, and where the two leaves of each meet
    const s = middle - 4.5 + i * 1.5
    k.block('steel', W, s - 0.06, s + 0.06, y, top, 0, 0.1, STEEL)
    if (i === 6) continue
    k.block('steel', W, s + 0.72, s + 0.78, y, top, 0, 0.06, STEEL)
    k.block('steel', W, s + 0.06, s + 1.44, y, y + 0.16, 0, 0.05, STEEL)
    k.block('steel', W, s + 0.06, s + 1.44, top - 0.1, top, 0, 0.05, STEEL)
    if (!k.fine) continue
    for (const e of [0.64, 0.84]) k.block('steel', W, s + e - 0.02, s + e + 0.02, y + 0.8, y + 1.5, 0.05, 0.12, '#d2d5d6')
  }
}

/** The auditorium: a blank white box that hangs out over the steps, and the picture on its front. */
function box({ k }: Work) {
  const { half, front, back, under, inner, left, right } = BOX
  k.group = NEAR
  const top = (u: number) => left + (right - left) * (u + half) / (half * 2)
  const at = (u: number, y: number, v: number): Point => [u, y, v]
  const m = (u: number, y: number): Spot => [u, y]
  k.quad('clad', at(-half, under, front), at(half, under, front), at(half, right, front), at(-half, left, front), WHITE, [m(-half, under), m(half, under), m(half, right), m(-half, left)])
  const sill = (v: number) => (v > FRONT ? under + (inner - under) * (front - v) / (front - FRONT) : inner - 2)
  for (const [u, tall, flip] of [[-half, left, false], [half, right, true]] as const) for (const [v0, v1] of [[front, FRONT], [FRONT, back]]) {
    const [a, b, c, d] = [at(u, sill(v1 === FRONT ? FRONT + 0.01 : v1), v1), at(u, sill(v0 === FRONT ? FRONT - 0.01 : v0), v0), at(u, tall, v0), at(u, tall, v1)]
    const [s, t] = [-v1, -v0]
    if (flip) k.quad('clad', b, a, d, c, WHITE, [m(t, b[1]), m(s, a[1]), m(s, tall), m(t, tall)])
    else k.quad('clad', a, b, c, d, WHITE, [m(-s, a[1]), m(-t, b[1]), m(-t, tall), m(-s, tall)])
  }
  k.quad('clad', at(half, 12, back), at(-half, 12, back), at(-half, left, back), at(half, right, back), WHITE)
  // its top, a little lower than its rim
  const rimmed = (v0: number, v1: number, u0: number, u1: number, y = 0) => k.quad('clad', at(u0, top(u0) - y, v1), at(u1, top(u1) - y, v1), at(u1, top(u1) - y, v0), at(u0, top(u0) - y, v0), y ? GRAVEL : WHITE)
  rimmed(back + 0.4, front - 0.4, -half + 0.4, half - 0.4, 0.5)
  rimmed(front - 0.4, front, -half, half)
  rimmed(back, back + 0.4, -half, half)
  rimmed(back, front, -half, -half + 0.4)
  rimmed(back, front, half - 0.4, half)
  for (const [u, v] of [[-7.5, -14], [5.5, -20]]) k.box('clad', [u - 3, 16, v - 3.5], [u + 3, top(u) + 1.5, v + 3.5], SHADE)
  for (const u of [-10.4, 10.2]) k.box('painted', [u - 0.45, top(u) - 1.5, front], [u + 0.45, top(u) - 0.8, front + 0.03], '#b9b6ae')

  // underneath: three bays of slats between two beams that spread towards the front
  const beam = (v: number, side: number) => side * (3.5 + (v - DOORS) / (front - DOORS) * 1.9)
  const lid = (v: number) => under + (inner - under) * Math.min(1, (front - v) / (front - FRONT))
  const plane = (finish: string, u0: number, u1: number, w0: number, w1: number, colour: string, down = 0) => {
    // from u0 to u1 at the back, from w0 to w1 at the front, seen from below
    k.quad(finish, at(u0, lid(DOORS) - down, DOORS), at(u1, lid(DOORS) - down, DOORS), at(w1, lid(front) - down, front), at(w0, lid(front) - down, front), colour, [[u0, DOORS], [u1, DOORS], [w1, front], [w0, front]])
  }
  const edge = half - 0.7
  plane('slatted', -edge, beam(DOORS, -1) - 0.45, -edge, beam(front, -1) - 0.45, '#d9d5cb')
  plane('slatted', beam(DOORS, -1) + 0.45, beam(DOORS, 1) - 0.45, beam(front, -1) + 0.45, beam(front, 1) - 0.45, '#d9d5cb')
  plane('slatted', beam(DOORS, 1) + 0.45, edge, beam(front, 1) + 0.45, edge, '#d9d5cb')
  for (const side of [-1, 1]) {
    const [a, b] = [beam(DOORS, side), beam(front, side)]
    plane('clad', a - 0.45, a + 0.45, b - 0.45, b + 0.45, WHITE, 0.42)
    for (const e of [-0.45, 0.45]) {
      const [p, q, r, s] = [at(a + e, lid(DOORS) - 0.42, DOORS), at(b + e, lid(front) - 0.42, front), at(b + e, lid(front), front), at(a + e, lid(DOORS), DOORS)]
      if (e > 0) k.quad('clad', q, p, s, r, SHADE)
      else k.quad('clad', p, q, r, s, SHADE)
    }
    k.quad('clad', at(b - 0.45, lid(front) - 0.42, front), at(b + 0.45, lid(front) - 0.42, front), at(b + 0.45, lid(front), front), at(b - 0.45, lid(front), front), WHITE)
    plane('clad', side > 0 ? edge : -half, side > 0 ? half : -edge, side > 0 ? edge : -half, side > 0 ? half : -edge, WHITE)
  }
  k.group = NEAR
  const { half: w, low, high } = SCREEN
  k.box('gloss', [-w - 0.22, low - 0.22, front], [w + 0.22, high + 0.22, front + 0.3], DARK, '')
  k.quad('film', at(-w, low, front + 0.31), at(w, low, front + 0.31), at(w, high, front + 0.31), at(-w, high, front + 0.31), '#ffffff', [[-1, -0.5], [1, -0.5], [1, 0.5], [-1, 0.5]])
  sitter(k, (x, y) => at(x * w, (low + high) / 2 + y * (high - low), front + 0.32), [0.42, -0.085], 0.45)
}

/** The front on both sides of the steps, the prow, and the block behind with its bands of white and glass. */
function block(work: Work) {
  const { k } = work
  k.group = NEAR
  const S = wall([-MOUTH, FRONT], [LEFT, FRONT])
  glass(k, S, 0, S.length, 0.25, GLASS_TOP - 0.9, { frames: 3 })
  k.face('clad', S, 0, S.length, -0.3, 0.25, 0.1, SHADE)
  k.block('clad', S, 0, S.length + 0.3, 6.75, 7.15, 0, 0.3, WHITE)
  for (const side of [-1, 1]) { // what the landing does not hide of the wall under the box
    const W = side > 0 ? wall([MOUTH, DOORS], [MOUTH, FRONT]) : wall([-MOUTH, FRONT], [-MOUTH, DOORS])
    k.face('clad', W, 0, W.length, 0, 8, 0, WHITE)
  }
  // the low hall: clear glass in wide bays, a deep white board over it, and dark glass standing back above
  const H = wall([RIGHT, FRONT], [MOUTH, FRONT])
  glass(k, H, 0, H.length, 0.15, 4.5, { colour: CLEAR, frames: 3 })
  k.face('clad', H, 0, H.length, -0.3, 0.15, 0.1, SHADE)
  k.block('clad', H, 0, H.length, 4.5, 6.1, 0, 1.3, WHITE)
  k.block('burning', H, 0.5, H.length - 0.5, 4.44, 4.5, 0.5, 0.62, '#ffdca8')
  k.cap('concrete', rect(MOUTH, -10, RIGHT, FRONT), 5.9, GRAVEL)
  const B = wall([RIGHT, -10], [MOUTH, -10])
  glass(k, B, 0, B.length, 5.9, 13, { colour: DEEP, frames: 3 })

  k.group = NEAR
  const top = 14
  const tall: Spot[] = [[LEFT, FRONT], [LEFT, BLOCK[2][1]]]
  // the long side to the service road, and the sides to the harbour: storeys of glass between white bands
  const storeys = (a: Spot, b: Spot, floors: readonly number[], high: number) => {
    const W = wall(a, b)
    k.face('clad', W, 0, W.length, -6, floors[0], 0, SHADE)
    floors.forEach((y, i) => {
      const next = floors[i + 1] ?? high
      k.block('clad', W, 0, W.length, y, y + 1.1, 0, 0.35, WHITE)
      glass(k, W, 0, W.length, y + 1.1, next, { colour: BLUE, floor: y, frames: 6 })
    })
  }
  storeys(tall[0], tall[1], [0, 4.7, 9.4], GLASS_TOP - 0.9)
  for (let i = 2; i + 2 < BLOCK.length; i++) storeys(BLOCK[i], BLOCK[i + 1], [0, 4.7, 9.4], top - 0.9)
  storeys(BLOCK[6], BLOCK[7], [0, 4.7, 9.4], top - 0.9)
  k.cap('concrete', BLOCK.map(([u, v], i): Spot => (i ? [u, v] : [u, -10])).flatMap((spot, i) => (i === 1 ? [[MOUTH, -10], [MOUTH, FRONT], spot] as Spot[] : [spot])), top - 0.2, GRAVEL)
  const line = [[RIGHT, -10], [MOUTH, -10]] as Spot[]
  rim(k, 'clad', line, 13, top + 0.4, WHITE)
  rim(k, 'clad', [[-BOX.half, FRONT], [LEFT, FRONT], [LEFT, -74]], GLASS_TOP - 0.9, GLASS_TOP + 0.3, WHITE)
  rim(k, 'clad', [...BLOCK.slice(2), [RIGHT, -10]], top - 0.9, top + 0.4, WHITE)
  const E = wall([RIGHT, -10], [RIGHT, FRONT]) // the end of the hall's roof, beside the prow
  k.face('clad', E, 0, E.length, 0, 6.1, 0, WHITE)
  for (const [u0, v0, u1, v1] of [[-30, -62, -18, -48], [20, -58, 40, -46], [-8, -88, 10, -76], [44, -74, 54, -60]]) {
    k.box('clad', [u0, top - 0.3, v0], [u1, top + 2.3, v1], SHADE)
    if (k.fine) for (let u = u0 + 1.5; u < u1 - 1; u += 2.6) k.box('steel', [u, top + 2.3, v0 + 2], [u + 1.4, top + 3, v1 - 2], STEEL)
  }
}

/** A point of glass towards the town, on a white foot, its upper storey leaning out, with two great pictures leaning on it. */
function prow({ k }: Work) {
  k.group = NEAR
  const ring: Spot[] = [[RIGHT, FRONT - 4], [45, -11.3], PROW.tip[0] as unknown as Spot, PROW.tip[1] as unknown as Spot, PROW.base as unknown as Spot]
  const out = offset(ring, 0.9)
  const sides: [Spot, Spot][] = [[ring[1], ring[2]], [ring[2], ring[3]], [ring[3], ring[4]]]
  for (const [a, b] of [[ring[4], ring[0]], [ring[0], ring[1]]]) { // where it meets the block
    const W = wall(a, b)
    k.face('clad', W, 0, W.length, 5, 11, 0, WHITE)
  }
  k.quad('clad', [RIGHT, 6, -10], [RIGHT, 6, FRONT], [out[4][0], 10.6, out[4][1]], [out[0][0], 10.6, out[0][1]], SHADE)
  for (const [a, b] of sides) {
    const W = wall(a, b)
    k.face('clad', W, 0, W.length, -1, 1, 0.12, WHITE)
    glass(k, W, 0, W.length, 1, 5, { frames: 3 })
  }
  k.cap('clad', offset(ring, 0.12), 1, WHITE)
  rim(k, 'clad', ring, 5, 6, WHITE, true, 0.5)
  soffit(k, 'clad', offset(ring, 0.5), 5, SHADE)
  k.cap('clad', offset(ring, 0.5), 6, WHITE)
  // the upper glass leans out to the line of the roof
  for (const i of [1, 2, 3]) {
    const j = i + 1
    const [a, b, c, d]: Point[] = [[ring[j][0], 6, ring[j][1]], [ring[i][0], 6, ring[i][1]], [out[i][0], 10.6, out[i][1]], [out[j][0], 10.6, out[j][1]]]
    const long = Math.hypot(a[0] - b[0], a[2] - b[2])
    k.quad('rooms', a, b, c, d, BLUE, [[0, 0.2], [long, 0.2], [long, 4.8], [0, 4.8]])
    if (k.fine) for (let n = 0; n <= Math.round(long / 1.5); n++) {
      const t = n / Math.round(long / 1.5)
      const mix = (p: Point, q: Point, by = 0): Point => [p[0] + (q[0] - p[0]) * t + by, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]
      const [wu, wv] = [(b[0] - a[0]) / long * 0.03, (b[2] - a[2]) / long * 0.03]
      const [low, high] = [mix(a, b), mix(d, c)]
      const [fu, fv] = [-wv * 2.2, wu * 2.2].map((w) => w * 1)
      k.quad('steel', [low[0] - wu + fu, low[1], low[2] - wv + fv], [low[0] + wu + fu, low[1], low[2] + wv + fv], [high[0] + wu + fu, high[1], high[2] + wv + fv], [high[0] - wu + fu, high[1], high[2] - wv + fv], '#3b4146')
    }
  }
  soffit(k, 'clad', offset(ring, 1.5), 10.6, SHADE)
  rim(k, 'clad', out, 10.6, 11.6, WHITE, true, 0.6)
  k.cap('concrete', out, 11.3, GRAVEL)
  // two pictures on its side to the square
  const W = wall(ring[3], ring[4])
  for (const [s, tone] of [[2.2, '#ffbbff'], [12.2, '#ff22ff']] as const) {
    const [w, low, high, d0, d1] = [6.4, 1.6, 9.8, 1.9, 0.95 + 0.9]
    const p = (along: number, up: number, o: number) => W.at(s + along, up, o)
    k.quad('gloss', p(w + 0.2, low - 0.2, d0), p(-0.2, low - 0.2, d0), p(-0.2, high + 0.2, d1 + 0.9), p(w + 0.2, high + 0.2, d1 + 0.9), DARK)
    k.quad('gloss', p(-0.2, low - 0.2, d0 - 0.25), p(w + 0.2, low - 0.2, d0 - 0.25), p(w + 0.2, high + 0.2, d1 + 0.65), p(-0.2, high + 0.2, d1 + 0.65), DARK)
    k.quad('film', p(w, low, d0 + 0.03), p(0, low, d0 + 0.03), p(0, high, d1 + 0.93), p(w, high, d1 + 0.93), tone, [[-0.45, -0.55], [0.45, -0.55], [0.45, 0.6], [-0.45, 0.6]])
  }
}

export function palais(work: Work) {
  steps(work)
  doors(work)
  box(work)
  block(work)
  prow(work)
}
