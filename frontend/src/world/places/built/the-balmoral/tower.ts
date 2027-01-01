import type { Point, Spot } from '../../kit/building/Faces'
import type { Kit } from '../../kit/building/Kit'
import { GLAZING, type Opening, type Wall, wall } from '../../kit/building/Walls'
import { CLOCK, EAVES, IRON, LEAD, PALE, SOOT, STONE, TOWER } from './measures'
import { ball, gable, prism, rounded, SAND } from './parts'
import type { Site } from './rise'

const TAU = Math.PI * 2
const [U, V] = TOWER.at

/** The four walls of a square about the tower's middle, clockwise. */
const square = (h: number): Spot[] => [[U - h, V - h], [U + h, V - h], [U + h, V + h], [U - h, V + h]]
const sides = (h: number): Wall[] => square(h).map((a, i, all) => wall(a, all[(i + 1) % 4]))

/** The numbers of the hours as their strokes: from one spot to another, in tenths of their height. */
const STROKES: Record<string, readonly (readonly [number, number, number, number])[]> = { I: [[0, 0, 0, 10]], V: [[-2.6, 10, 0, 0], [2.6, 10, 0, 0]], X: [[-2.6, 10, 2.6, 0], [2.6, 10, -2.6, 0]] }
const WIDE: Record<string, number> = { I: 2.4, V: 6.4, X: 6.4 }
const HOURS = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']

/** A white glass face lit from within, its hours in black, and two hands. */
function dial(k: Kit, W: Wall, out: number) {
  const [s, y, R] = [W.length / 2, TOWER.dial, 2.1]
  const N = k.fine ? 36 : 20
  const at = (a: number, r: number, d: number): Point => W.at(s + Math.sin(a) * r, y + Math.cos(a) * r, d)
  for (let i = 0; i < N; i++) {
    const [a, b] = [i / N * TAU, (i + 1) / N * TAU]
    k.tri('dial', at(0, 0, out), at(a, R, out), at(b, R, out), '#dcd6c2')
    k.quad('iron', at(a, R - 0.1, out + 0.03), at(a, R, out + 0.03), at(b, R, out + 0.03), at(b, R - 0.1, out + 0.03), '#1b1b1c')
    k.quad(SAND, at(a, R, out + 0.22), at(a, R + 0.42, out + 0.22), at(b, R + 0.42, out + 0.22), at(b, R, out + 0.22), PALE)
    k.quad(SAND, at(a, R + 0.42, out + 0.22), at(a, R + 0.42, out - 0.1), at(b, R + 0.42, out - 0.1), at(b, R + 0.42, out + 0.22), SOOT)
    k.quad(SAND, at(a, R, out), at(a, R, out + 0.22), at(b, R, out + 0.22), at(b, R, out), SOOT)
  }
  /** A straight stroke between two spots given along and up from the middle. */
  const stroke = (p: Spot, q: Spot, thick: number, d: number, thin = thick) => {
    const [dx, dy] = [q[0] - p[0], q[1] - p[1]]
    const l = Math.hypot(dx, dy)
    const [nx, ny] = [dy / l / 2, -dx / l / 2]
    const spot = (o: Spot, n: number): Point => W.at(s - o[0] - nx * n, y + o[1] + ny * n, d) // whoever looks at a wall has its beginning on the right
    k.quad('iron', spot(p, -thick), spot(p, thick), spot(q, thin), spot(q, -thin), '#151516')
  }
  HOURS.forEach((name, hour) => {
    const a = hour / 12 * TAU
    const [out_, along]: [Spot, Spot] = [[Math.sin(a), Math.cos(a)], [Math.cos(a), -Math.sin(a)]]
    const [H, foot] = [0.5, 1.36]
    let x = -[...name].reduce((sum, each) => sum + WIDE[each], 0) / 2
    for (const each of name) {
      x += WIDE[each] / 2
      for (const [x0, y0, x1, y1] of STROKES[each]) {
        const put = (px: number, py: number): Spot => {
          const [p, r] = [(x + px) * H / 10, foot + py * H / 10]
          return [along[0] * p + out_[0] * r, along[1] * p + out_[1] * r]
        }
        stroke(put(x0, y0), put(x1, y1), 0.075, out + 0.025)
      }
      x += WIDE[each] / 2
    }
  })
  const hand = (a: number, long: number, thick: number, d: number) => stroke([-Math.sin(a) * long * 0.22, -Math.cos(a) * long * 0.22], [Math.sin(a) * long, Math.cos(a) * long], thick, out + d, thick * 0.35)
  hand((CLOCK.hour + CLOCK.minute / 60) / 12 * TAU, 1.15, 0.24, 0.06)
  hand(CLOCK.minute / 60 * TAU, 1.72, 0.17, 0.09)
}

/** Open ribs of iron that lean in to one point, with a ring round their feet and a finial. */
function crown(k: Kit) {
  const { crown: foot, top } = TOWER
  const n = 8
  const curve = [[1.75, 0], [2.02, 0.5], [2.06, 1.05], [1.86, 1.65], [1.4, 2.2], [0.8, 2.62], [0.2, 2.9]] as const
  const line = k.fine ? curve : curve.filter((_, i) => i !== 1 && i !== 5)
  for (let i = 0; i < n; i++) {
    const a = (i + 0.5) / n * TAU
    const [p, q] = [Math.sin(a), Math.cos(a)]
    const T = 0.11
    line.slice(1).forEach(([r1, y1], m) => {
      const [r0, y0] = line[m]
      const at = (r: number, y: number, s: number): Point => [U + p * r + q * s, foot + y, V + q * r - p * s]
      for (const [d, way] of [[0.13, 1], [-0.13, -1]] as const) { // its outer and its inner face
        if (way > 0) k.quad('iron', at(r0 + d, y0, -T), at(r0 + d, y0, T), at(r1 + d, y1, T), at(r1 + d, y1, -T), IRON)
        else k.quad('iron', at(r0 + d, y0, T), at(r0 + d, y0, -T), at(r1 + d, y1, -T), at(r1 + d, y1, T), IRON)
      }
      for (const way of [1, -1]) k.quad('iron', at(r0 + 0.13 * way, y0, T * way), at(r0 - 0.13 * way, y0, T * way), at(r1 - 0.13 * way, y1, T * way), at(r1 + 0.13 * way, y1, T * way), IRON)
    })
    if (k.fine) k.lathe('iron', U + p * 2.1, V + q * 2.1, [[0.02, foot + 1.2], [0.15, foot + 1.4], [0, foot + 1.72]], IRON, 5) // a crocket on each
  }
  k.lathe('iron', U, V, [[1.9, foot - 0.1], [1.98, foot - 0.1], [1.98, foot + 0.18], [1.7, foot + 0.18]], IRON, 16)
  k.lathe('iron', U, V, [[0.24, foot + 2.75], [0.3, foot + 2.95], [0.12, foot + 3.1], [0.26, foot + 3.35], [0.2, foot + 3.55], [0.05, foot + 3.7], [0.04, top + 1.7], [0, top + 1.72]], IRON, 8)
  k.lathe('shine', U, V, [[0, foot + 0.3], [0.34, foot + 0.55], [0.34, foot + 1], [0, foot + 1.25]], '#ffd596', 8)
}

/** The clock tower over the door: a plain shaft, an arcade on brackets, four clocks, turrets, a leaden spire and an open crown of iron. */
export function tower({ k, many, detail }: Site) {
  const fine = detail.mouldings
  const { half: H, arcade, stage, wall: end, lantern } = TOWER
  k.group = 'own tower'
  const light = (s: number, w: number, y0: number, y1: number): Opening => ({ s, w, y0, y1, nx: 1, ny: 1, type: GLAZING.plate, recess: 0.35, sill: false, floor: 5 })
  sides(H).forEach((W) => {
    const openings = [...[-1.1, 1.1].map((d) => light(H + d, 1.05, 25.2, 28)), ...[-1.25, 0, 1.25].map((d) => light(H + d, 0.95, 31.3, 35.3))]
    k.front(SAND, W, EAVES - 1, arcade, openings, STONE)
    for (const each of openings) rounded(k, W, each, 0, STONE)
    for (const s of [0, W.length - 1.25]) k.block(SAND, W, s, s + 1.25, EAVES, arcade - 0.3, 0, 0.2, STONE, 'b') // flat piers up its corners
    if (fine) for (const s of [1.25, W.length - 1.25]) k.face(SAND, W, s - 0.13, s + 0.13, EAVES + 1, arcade - 0.4, 0.015, SOOT)
    k.block(SAND, W, 2.3, W.length - 2.3, 29.1, 29.4, 0, 0.5, PALE) // a small balcony
    k.parapet([W.spot(2.3, 0.5), W.spot(W.length - 2.3, 0.5)], 29.4, { style: 'turned', h: 0.85, colour: PALE, finish: SAND })
    // small arches on brackets, which carry the stage of the clocks
    const n = fine ? 9 : 6
    for (let i = 0; i < n; i++) {
      const s = (i + 0.5) * W.length / n
      k.block(SAND, W, s - 0.19, s + 0.19, arcade - 1.25, arcade + 0.5, 0, 0.62, PALE)
      if (!fine) continue
      const a: Opening = { s: s + W.length / n / 2, w: W.length / n - 0.38, y0: arcade, y1: arcade + 1 }
      if (i < n - 1) rounded(k, W, { ...a, recess: 0.55 }, 0.6, STONE, false)
    }
  })
  k.sweep(SAND, square(H), [[0, 29.95], [0.34, 30.15], [0.34, 30.4], [0, 30.5]], PALE)
  k.sweep(SAND, square(H), [[0.3, arcade + 0.35], [0.6, arcade + 0.5]], SOOT)
  k.sweep(SAND, square(H), [[0.6, arcade + 0.5], [0.6, arcade + 1], [0.82, arcade + 1.2], [0.82, arcade + 1.5], [-0.3, arcade + 1.6]], PALE)
  const S = H - 0.25
  sides(S).forEach((W) => {
    k.face(SAND, W, 0, W.length, stage - 0.3, end, 0, STONE)
    dial(k, W, 0.02)
    const gap = W.length / 2 - 2.75
    for (const s of [gap, W.length - gap]) k.block(SAND, W, s - 0.17, s + 0.17, stage, end - 0.4, 0, 0.3, PALE)
  })
  k.sweep(SAND, square(S), [[0, end - 0.55], [0.5, end - 0.25], [0.5, end], [0, end + 0.1]], PALE)
  many('gable', (f) => gable(f, fine), sides(S).map((W) => ({ at: [W.spot(S, 0.3)[0], end - 0.1, W.spot(S, 0.3)[1]], turn: Math.atan2(W.facing[0], W.facing[1]), size: [0.92, 0.62, 1] })))
  for (const [du, dv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { // a turret of eight sides at each corner
    const at: Spot = [U + du * S, V + dv * S]
    prism(k, SAND, at, 8, [[0.2, arcade - 1.6], [0.85, arcade - 0.2], [1.1, arcade + 0.8]], SOOT)
    prism(k, SAND, at, 8, [[1.1, arcade + 0.8], [1.1, end + 0.4]], STONE)
    for (const y of [stage + 0.4, TOWER.dial, end + 0.4]) prism(k, SAND, at, 8, [[1.1, y - 0.25], [1.3, y - 0.05], [1.3, y + 0.1], [1.05, y + 0.18]], PALE)
    prism(k, SAND, at, 8, [[1.15, end + 0.5], [1.02, end + 1.5], [0.66, end + 2.6], [0.28, end + 3.5], [0.1, end + 4]], STONE)
    ball(k, [at[0], end + 3.9, at[1]], 0.2, fine)
  }
  prism(k, 'seamed', [U, V], 4, [[S * 1.38, end], [S * 1.18, end + 0.9], [S * 0.86, end + 2.3], [S * 0.68, end + 3.5], [S * 0.6, lantern - 0.3]], LEAD)
  prism(k, 'lead', [U, V], 8, [[2.7, lantern - 0.5], [2.95, lantern - 0.3], [2.95, lantern], [2.3, lantern + 0.05]], LEAD)
  prism(k, 'shine', [U, V], 8, [[1.35, lantern], [1.35, TOWER.crown - 0.3]], '#c98c50')
  for (let i = 0; i < 8; i++) { // the posts of the lantern
    const a = (i + 0.5) / 8 * TAU
    k.lathe('lead', U + Math.sin(a) * 1.75, V + Math.cos(a) * 1.75, [[0.17, lantern], [0.15, TOWER.crown - 0.35]], LEAD, 5)
  }
  prism(k, 'lead', [U, V], 8, [[1.6, TOWER.crown - 0.4], [2.15, TOWER.crown - 0.3], [2.15, TOWER.crown - 0.05], [0.001, TOWER.crown + 0.1]], LEAD)
  crown(k)
}
