import { Color } from 'three'
import type { Point, Spot } from '../../kit/building/Faces'
import { alongLine } from '../../kit/land/rows'
import type { Finesse } from '../../kit/plants/crowns'
import { grow } from '../../kit/plants/kinds'
import { BARK, COLUMNS, ROWS } from '../../kit/plants/leafSheet'
import type { Stand } from '../../kit/parts'
import { chance } from '../../kit/random'
import type { Shape } from '../../kit/shape'
import type { Work } from '../kind'
import type { House } from './casements'
import { Clay } from './clay'
import { tiled } from './roof'
import { tube } from './house'

// On either side of the lawn: an old orchard in blossom with a swing and three hives, and a kitchen garden within its brick walls.

/** A small broad tree in flower: most of its sprays white and pink, and green leaves between. */
function apple(fine: Finesse): Shape {
  const { attributes, ...rest } = grow('broad', fine)
  const color = attributes.color.array.slice()
  const uv = attributes.uv.array
  const random = chance(33)
  const share = fine === 2 ? 0.68 : 0.9 // where a few sprays stand for all, a green one would be a hole
  for (let i = 0; i < color.length / 3; i += 6) {
    const cell = Math.floor(uv[i * 2] * COLUMNS) + COLUMNS * Math.floor((1 - uv[i * 2 + 1]) * ROWS)
    const own = random()
    for (let n = i; n < Math.min(i + 6, color.length / 3); n++) {
      if (cell === BARK) color.set([0.16, 0.13, 0.1], n * 3)
      else {
        const light = 0.55 + color[n * 3 + 1] * 1.5 // as light as its leaves would be there
        color.set(own < share ? [1.05 * light, 0.84 * light, 0.84 * light] : [0.4 * light, 0.56 * light, 0.2 * light], n * 3)
      }
    }
  }
  return { ...rest, attributes: { ...attributes, color: { array: color, size: 3 } } }
}

const TREES: readonly (readonly [u: number, v: number, high: number])[] = [[22.5, 2.5, 5.2], [29, 4.4, 4.6], [35.5, 1.6, 5.4], [24.4, -5, 4.8], [31.4, -4.2, 5.3], [38, -6.4, 4.5], [27.5, 12.6, 4.4], [34.2, 10.4, 5], [41, 7, 4.7]]
function orchard({ to, at, detail, whole }: Work) {
  const random = chance(1888)
  const fine = whole ? detail.crowns.close : detail.crowns.near
  const stands = TREES.map(([u, v, high]): Stand => {
    const light = 0.88 + random() * 0.24
    return { at: [u, at(u, v) - 0.1, v], turn: random() * 6.3, size: [high * 0.52, high, high * 0.52], colour: new Color(light, light * (0.95 + random() * 0.07), light) }
  })
  // the last two in the orchard are those that a camera passes, and keep more of their leaves on small screens
  const { close } = detail.crowns
  const about = { name: 'own trees apple', frame: 'building', finish: 'leaves', casts: true, receives: true } as const
  to.crowd(to.shape(`apple ${fine}`, () => apple(fine)), stands.slice(0, -2), about)
  to.crowd(to.shape(`apple ${close}`, () => apple(close)), stands.slice(-2), about)
  // petals that have come down in the night
  const fallen = TREES.flatMap(([u, v]) => Array.from({ length: whole ? 26 : 0 }, () => {
    const [a, r] = [random() * 6.3, Math.sqrt(random()) * 3]
    const [x, z] = [u - 0.6 + Math.cos(a) * r, v + Math.sin(a) * r]
    return { at: [x, at(x, z) + 0.1, z] as const, turn: random() * 6.3, size: 0.05 + random() * 0.05, colour: new Color('#f4dcd8') }
  }))
  to.crowd(to.shape('petal', () => new Clay().sheet([[-1, 0, -0.7], [1, 0.3, -0.6], [0.9, 0, 0.8], [-0.8, 0.2, 0.6]], '#ffffff').build()), fallen, { name: 'flowers fallen', frame: 'building', finish: 'skin', spare: 'detail' })
  const c = new Clay()
  // the swing, on two ropes from a beam between two posts that lean together
  const [u, v] = [20.2, 7.6]
  const y = at(u, v)
  for (const x of [-1.5, 1.5]) for (const z of [-0.8, 0.8]) c.limbOf([u + x * 1.08, y - 0.1, v + z], [u + x, y + 2.75, v], 0.055, 0.045, '#8b7355', 6)
  c.limbOf([u - 1.75, y + 2.75, v], [u + 1.75, y + 2.75, v], 0.06, 0.06, '#8b7355', 6)
  for (const x of [-0.26, 0.26]) c.limbOf([u + x, y + 2.72, v], [u + x, y + 0.52, v + 0.22], 0.014, 0.014, '#cdbf9c', 4)
  c.box([u, y + 0.5, v + 0.22], [0.66, 0.04, 0.26], '#a5453c')
  // three hives, white, each under its own small roof
  for (const [hu, hv, turn] of [[39.6, 0.6, 0.3], [41.8, 1.2, 0.5], [43.8, 0.2, 0.2]]) {
    const h = at(hu, hv)
    for (const [low, high, wide] of [[0.12, 0.34, 0.62], [0.36, 0.58, 0.58], [0.6, 0.8, 0.54]]) c.box([hu, h + (low + high) / 2, hv], [wide, high - low, wide], '#e9e4d4', turn)
    c.skin([{ at: [hu, h + 0.8, hv], wide: 0.4, high: 0.4 }, { at: [hu, h + 1.02, hv], wide: 0.05, high: 0.05 }], '#8f9a94', 4)
  }
  to.add(c.build(), { name: 'own swing', frame: 'building', finish: 'skin', casts: true, receives: true })
}

/** The corners of the kitchen garden, nearest the lawn first, and the door in its wall. */
export const WALLED = { from: [-35, -1] as Spot, to: [-19.2, 15.6] as Spot, high: 2.2, door: 10.6 }
function kitchen(k: House, work: Work) {
  const { at, plant, flowers, whole, detail } = work
  const { from: [u0, v0], to: [u1, v1], high, door } = WALLED
  k.group = 'own walled garden'
  const [OLD, TOP] = ['#875545', '#6e4438']
  const wall = (line: readonly Spot[]) => {
    alongLine(k, 'bricks', line.flat(), at, { high, thick: 0.36, colour: OLD, step: 3 })
    // a coping of tiles set on edge, a little wider than the wall
    alongLine(k, 'bricks', line.flat(), (u, v) => at(u, v) + high, { high: 0.12, thick: 0.5, colour: TOP, step: 3, foot: 0 })
  }
  wall([[u1, door - 0.6], [u1, v0], [u0, v0], [u0, v1], [u1, v1], [u1, door + 0.6]])
  for (const v of [door - 0.75, door + 0.75]) {
    const y = at(u1, v)
    k.box('bricks', [u1 - 0.27, y - 0.3, v - 0.25], [u1 + 0.27, y + high + 0.45, v + 0.25], OLD)
    k.lathe('flags', u1, v, [[0.3, y + high + 0.45], [0.3, y + high + 0.53], [0.1, y + high + 0.6], [0.2, y + high + 0.78], [0.14, y + high + 0.94], [0, y + high + 1]], '#c9bda3', k.fine ? 9 : 6)
  }
  // its door stands open, a faded blue, and rows of young green are seen through it
  const y = at(u1, door)
  k.quad('boards', [u1 - 0.1, y + 0.06, door - 0.5], [u1 - 0.95, y + 0.06, door - 0.72], [u1 - 0.95, y + 2.05, door - 0.72], [u1 - 0.1, y + 2.05, door - 0.5], '#66848a')
  k.quad('boards', [u1 - 0.95, y + 0.06, door - 0.74], [u1 - 0.1, y + 0.06, door - 0.52], [u1 - 0.1, y + 2.05, door - 0.52], [u1 - 0.95, y + 2.05, door - 0.74], '#66848a')
  // a glasshouse along the far wall, white bars over old glass
  const [a, b, c, d] = [u0 + 0.5, u0 + 4.2, v0 + 2, v1 - 3]
  const g = at(u0 + 2, (c + d) / 2)
  const middle = (a + b) / 2
  k.box('bricks', [a, g - 0.3, c], [b, g + 0.7, d], OLD)
  const pane = (p: Point, q: Point, r: Point, s: Point) => k.quad('gloss', p, q, r, s, '#8fa9ac')
  pane([a, g + 0.7, c], [a, g + 0.7, d], [a, g + 2.2, d], [a, g + 2.2, c])
  pane([b, g + 0.7, d], [b, g + 0.7, c], [b, g + 2.2, c], [b, g + 2.2, d])
  pane([a, g + 2.2, d], [middle, g + 3.5, d], [middle, g + 3.5, c], [a, g + 2.2, c])
  pane([middle, g + 3.5, d], [b, g + 2.2, d], [b, g + 2.2, c], [middle, g + 3.5, c])
  for (const v of [c, d]) {
    pane([a, g + 0.7, v], [b, g + 0.7, v], [b, g + 2.2, v], [a, g + 2.2, v])
    k.tri('gloss', [a, g + 2.2, v], [b, g + 2.2, v], [middle, g + 3.5, v], '#8fa9ac')
  }
  const bars = k.fine ? 9 : 4
  for (let i = 0; i <= bars; i++) {
    const v = c + (d - c) * i / bars
    for (const [p, q] of [[[a, g + 0.7, v], [a, g + 2.2, v]], [[b, g + 0.7, v], [b, g + 2.2, v]], [[a, g + 2.2, v], [middle, g + 3.5, v]], [[b, g + 2.2, v], [middle, g + 3.5, v]]] as [Point, Point][]) tube(k, p, q, 0.035, '#e4e1d6', 4)
  }
  for (const [u, h] of [[a, 2.2], [b, 2.2], [middle, 3.5], [b, 0.72]]) tube(k, [u, g + h, c], [u, g + h, d], 0.045, '#e4e1d6', 4)
  // wigwams of hazel for the beans, rows of green, and pears trained on the warm side of the wall
  const c2 = new Clay()
  for (const [u, v] of [[-22.5, 4], [-22.5, 13], [-26, 4]]) for (let i = 0; i < 6; i++) {
    const turn = i * 1.047
    c2.limbOf([u + Math.cos(turn) * 0.6, at(u, v), v + Math.sin(turn) * 0.6], [u - Math.cos(turn) * 0.07, at(u, v) + 2.5, v - Math.sin(turn) * 0.07], 0.016, 0.012, '#8f7550', 4)
  }
  work.to.add(c2.build(), { name: 'own bean poles', frame: 'building', finish: 'skin', casts: true })
  const random = chance(31)
  if (whole) flowers(Array.from({ length: 150 }, (_, i) => {
    const row = i % 6
    const [u, v] = [-29 + row * 1.5 + (random() - 0.5) * 0.2, v0 + 2 + random() * (v1 - v0 - 4)]
    return { at: [u, v] as Spot, y: at(u, v) + 0.1, size: 0.34 + random() * 0.2, colour: ['#7fa05a', '#5d8440', '#93a878', '#6e9450'][row % 4] }
  }), 'hedge')
  // what has grown up outside it: lilac at the corner, and bushes along the side that the lawn sees
  plant('laurel', [[-20.3, 3.1], [-22.6, 1.5], [-28.4, 1.9], [-31, 2.9], [-33.6, 1.6]].map(([u, h]) => ({ at: [u, v1 + 1.2] as Spot, high: h, wide: h * 0.62, tint: new Color(1.25, 1.2, 0.8) })), 1)
  if (whole) flowers(Array.from({ length: 150 }, (_, i) => {
    const [a, t, [u, h]] = [random() * 6.3, random(), ([[-20.3, 3.1], [-31, 2.9]] as const)[i % 2]]
    const r = h * 0.56 * Math.sqrt(1 - (t * 1.3 - 0.4) ** 2)
    return { at: [u + Math.cos(a) * r, v1 + 1.2 + Math.sin(a) * r] as Spot, y: at(u, v1) + h * (0.35 + t * 0.55), size: 0.24 + random() * 0.14, colour: ['#b79bd6', '#cdb6e4', '#a486c8'][i % 3] }
  }))
  const pears = [[-30.5, 12.6, 4.4], [-25.6, 9, 3.9], [-27.5, 1.6, 4.6]].map(([u, v, h]): Stand => ({ at: [u, at(u, v), v], turn: h * 5, size: [h * 0.36, h, h * 0.36], colour: new Color(0.95, 1, 0.95) }))
  work.to.crowd(work.to.shape(`apple ${detail.crowns.near}`, () => apple(detail.crowns.near)), pears, { name: 'own trees pear', frame: 'building', finish: 'leaves', casts: true, receives: true })
}

/** The stables: a long range of brick under tiles, with an arch in the middle, and over it a clock in a small white turret. */
export const YARD = { u: -48, from: -4, to: 22 }
function stables(k: House, { at, to }: Work) {
  const { u, from, to: end } = YARD
  const [deep, eaves, ridge, middle] = [6.4, 3.1, 6.2, (from + end) / 2]
  const y = Math.min(at(u, from), at(u, end), at(u, middle)) + 0.1
  const back = u - deep
  const [BRICKS, TILES] = ['#7a4f42', '#5b3a32']
  k.group = 'own stables'
  const W = { a: [u, from] as Spot, b: [u, end] as Spot }
  k.box('bricks', [back, y - 2, W.a[1]], [u, y + eaves, W.b[1]], BRICKS, 'bt')
  tiled(k, [[u + 0.45, y + eaves - 0.25, end + 0.3], [u + 0.45, y + eaves - 0.25, from - 0.3], [u - deep / 2, y + ridge, from - 0.3], [u - deep / 2, y + ridge, end + 0.3]], TILES)
  tiled(k, [[back - 0.45, y + eaves - 0.25, from - 0.3], [back - 0.45, y + eaves - 0.25, end + 0.3], [u - deep / 2, y + ridge, end + 0.3], [u - deep / 2, y + ridge, from - 0.3]], TILES)
  k.tri('bricks', [back, y + eaves, end], [u, y + eaves, end], [u - deep / 2, y + ridge, end], BRICKS)
  k.tri('bricks', [u, y + eaves, from], [back, y + eaves, from], [u - deep / 2, y + ridge, from], BRICKS)
  // loose boxes, their doors in two halves and the upper ones hooked back
  const face = (v0: number, v1: number, y0: number, y1: number, out: number, finish: string, colour: string) => k.quad(finish, [u + out, y + y0, v1], [u + out, y + y0, v0], [u + out, y + y1, v0], [u + out, y + y1, v1], colour)
  const heads: Stand[] = []
  for (let i = 0; i < 6; i++) {
    const v = from + 2 + i * 2.9 + (i > 2 ? 7 : 0)
    face(v - 0.62, v + 0.62, 0, 2.3, 0.02, 'lead', '#1d1815')
    face(v - 0.62, v + 0.62, 0.05, 1.2, 0.06, 'boards', '#33594a')
    face(v + 0.64, v + 1.24, 1.25, 2.3, 0.07, 'boards', '#33594a')
    face(v - 0.8, v + 0.8, 2.3, 2.52, 0.03, 'painted', '#ddd2b8')
    if (i % 2 === 0 || i === 3) heads.push({ at: [u - 0.75, y - 0.02, v], turn: Math.PI / 2, colour: new Color(['#6d3c24', '#8f4a26', '#4a2c20', '#b9b6b4'][i >> 1 & 3]) })
  }
  to.crowd(to.shape('looking out', () => lookingOut()), heads, { name: 'own heads', frame: 'building', finish: 'skin' })
  // a pitching door for hay in each gable, and a white board along its slopes
  for (const [v, out] of [[end, 1], [from, -1]]) {
    const on = (x: number, h: number, more = 0.03): Point => [u - deep / 2 + x * out, y + h, v + out * more]
    k.quad('boards', on(-0.6, eaves + 0.2), on(0.6, eaves + 0.2), on(0.6, eaves + 1.7), on(-0.6, eaves + 1.7), '#33594a')
    k.quad('painted', on(-0.75, eaves + 1.7), on(0.75, eaves + 1.7), on(0.75, eaves + 1.86), on(-0.75, eaves + 1.86), '#ddd2b8')
    for (const x of [-1, 1]) {
      const [a, b, c, d] = [on(x * (deep / 2 + 0.4), eaves - 0.42, 0.28), on(0, ridge - 0.17, 0.28), on(0, ridge + 0.03, 0.28), on(x * (deep / 2 + 0.4), eaves - 0.22, 0.28)]
      if (x < 0) k.quad('painted', a, b, c, d, '#ded5bf')
      else k.quad('painted', b, a, d, c, '#ded5bf')
    }
  }
  // the middle stands out under a gable of its own
  const [p, q, top] = [middle - 2.6, middle + 2.6, eaves + 1.2]
  k.box('bricks', [u - deep / 2, y - 2, p], [u + 0.7, y + top, q], BRICKS, 'bt')
  k.tri('bricks', [u + 0.7, y + top, q], [u + 0.7, y + top, p], [u + 0.7, y + top + 2.1, middle], BRICKS)
  const [low, high, near, far] = [y + top - 0.28, y + top + 2.15, u + 1, u - deep / 2]
  tiled(k, [[far, low, q + 0.35], [near, low, q + 0.35], [near, high, middle], [far, high, middle]], TILES)
  tiled(k, [[near, low, p - 0.35], [far, low, p - 0.35], [far, high, middle], [near, high, middle]], TILES)
  const N = k.fine ? 12 : 7
  const round = (r: number, i: number, out: number): Point => [u + out, y + 2.1 + Math.sin(i / N * Math.PI) * r, middle + Math.cos(i / N * Math.PI) * r]
  face(middle - 1.35, middle + 1.35, 0, 2.1, 0.72, 'lead', '#201a17')
  for (let i = 0; i < N; i++) {
    k.tri('lead', [u + 0.72, y + 2.1, middle], round(1.35, i, 0.72), round(1.35, i + 1, 0.72), '#201a17')
    k.quad('painted', round(1.35, i, 0.74), round(1.62, i, 0.74), round(1.62, i + 1, 0.74), round(1.35, i + 1, 0.74), '#d9cdb2')
  }
  // the turret: a white box with a clock on each side, a lead cap and a vane
  const [cu, r, foot] = [u - 0.9, 0.95, y + top + 1.3]
  k.box('painted', [cu - r, foot, middle - r], [cu + r, foot + 2.6, middle + r], '#e6dfcc')
  k.box('painted', [cu - r - 0.14, foot + 2.6, middle - r - 0.14], [cu + r + 0.14, foot + 2.76, middle + r + 0.14], '#ebe4d2')
  k.lathe('lead', cu, middle, [[1.42, foot + 2.76], [1.05, foot + 3.2], [0.35, foot + 3.9], [0.06, foot + 4.5], [0.03, foot + 5.5], [0, foot + 5.5]], '#7c8482', 8)
  k.box('gilt', [cu - 0.02, foot + 5.1, middle - 0.55], [cu + 0.02, foot + 5.18, middle + 0.4], '#c9a04a', '')
  const out = r + 0.02
  for (const side of [0, 1, -1]) {
    const on = (x: number, h: number, more = 0): Point => (side ? [cu + side * x, foot + 1.55 + h, middle + side * (out + more)] : [cu + out + more, foot + 1.55 + h, middle - x])
    const M = k.fine ? 18 : 10
    for (let i = 0; i < M; i++) {
      const [a0, a1] = [i / M * Math.PI * 2, (i + 1) / M * Math.PI * 2]
      k.tri('painted', on(0, 0), on(Math.cos(a0) * 0.72, Math.sin(a0) * 0.72), on(Math.cos(a1) * 0.72, Math.sin(a1) * 0.72), '#24443f')
      k.tri('painted', on(0, 0, 0.01), on(Math.cos(a0) * 0.62, Math.sin(a0) * 0.62, 0.01), on(Math.cos(a1) * 0.62, Math.sin(a1) * 0.62, 0.01), '#ebe7dc')
    }
    const hand = (turn: number, long: number, wide: number) => { // it is seven o'clock
      const [s, c] = [Math.sin(turn), Math.cos(turn)]
      k.quad('iron', on(c * wide, -s * wide, 0.02), on(s * long + c * wide * 0.4, c * long - s * wide * 0.4, 0.02), on(s * long - c * wide * 0.4, c * long + s * wide * 0.4, 0.02), on(-c * wide, s * wide, 0.02), '#1c1a19')
    }
    hand(0.02, 0.54, 0.03)
    hand(Math.PI * 7 / 6, 0.36, 0.045)
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2
      const [x, h] = [Math.sin(a) * 0.53, Math.cos(a) * 0.53]
      k.quad('iron', on(x - 0.02, h - 0.035, 0.02), on(x + 0.02, h - 0.035, 0.02), on(x + 0.02, h + 0.035, 0.02), on(x - 0.02, h + 0.035, 0.02), '#1c1a19')
    }
  }
}

/** The head and neck of a horse over its half door, facing v. Dyed by the coat of each. */
function lookingOut(): Shape {
  const c = new Clay()
  c.skin([{ at: [0, 1.15, 0.2], wide: 0.17, high: 0.3 }, { at: [0, 1.42, 0.55], wide: 0.13, high: 0.22 }, { at: [0, 1.72, 0.86], wide: 0.1, high: 0.16 }, { at: [0, 1.86, 1], wide: 0.07, high: 0.1 }], '#ffffff', 9)
  c.skin([{ at: [0, 1.92, 0.94], wide: 0.06, high: 0.07 }, { at: [0, 1.86, 1.04], wide: 0.09, high: 0.13 }, { at: [0, 1.72, 1.16], wide: 0.088, high: 0.13 }, { at: [0, 1.52, 1.3], wide: 0.06, high: 0.085 }, { at: [0, 1.4, 1.38], wide: 0.058, high: 0.07, colour: '#8a7f7c' }], '#ffffff', 9)
  for (const x of [-0.06, 0.06]) c.skin([{ at: [x, 1.94, 0.96], wide: 0.03, high: 0.02 }, { at: [x * 1.2, 2.08, 0.97], wide: 0.008, high: 0.008 }], '#ffffff', 4)
  return c.build()
}

export function grounds(k: House, work: Work) {
  orchard(work)
  kitchen(k, work)
  stables(k, work)
}
