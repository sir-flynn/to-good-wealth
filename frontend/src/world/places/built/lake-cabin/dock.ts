import type { Point } from '../../kit/building/Faces'
import { chance } from '../../kit/random'
import type { Work } from '../kind'
import { ANGLER, CANOE, DOCK, END, FLOAT, LAKE, PLANE, TROUT } from './measures'
import type { Solid } from './Solid'

const DECK = LAKE + DOCK.deck
const [PLANKS, PILE, PALE, WHITE, IRON] = [['#a88463', '#9d8a78', '#a3917f', '#97826d'], '#7d6651', '#c4ab8b', '#e4e0d6', '#2b2a2c']
/** Where its piles stand, and which of them carry a lantern. */
const PILES: [u: number, v: number, lamp?: true][] = [
  [-6.18, 21.4], [-3.82, 21.4], [-6.18, 25, true], [-3.82, 25], [-6.18, 28.6], [-3.82, 28.6, true], [END.u0 - 0.14, END.v0 + 0.2], [END.u1 + 0.14, END.v0 + 0.3], [END.u0 - 0.14, END.v1 - 0.3, true], [END.u1 + 0.14, END.v1 - 0.25],
]

/** A white slatted chair with wide arms, leaning well back. */
function chair(s: Solid, [x, z]: readonly [number, number], turn: number, flask: boolean) {
  s.at([x, DECK, z], turn, () => {
    for (let i = 0; i < 4; i++) s.at([0, 0.35 - i * 0.035, 0.26 - i * 0.13], 0, () => s.box('painted', [0, 0, 0], [0.56, 0.022, 0.115], WHITE), -15)
    for (let i = 0; i < 5; i++) s.at([-0.24 + i * 0.12, 0.2, -0.2], 0, () => s.box('painted', [0, 0.45 - Math.abs(i - 2) * 0.035, 0], [0.11, 0.9 - Math.abs(i - 2) * 0.07, 0.022], WHITE), -24)
    for (const side of [-1, 1]) {
      s.box('painted', [side * 0.37, 0.56, 0.05], [0.15, 0.026, 0.84], WHITE)
      s.box('painted', [side * 0.35, 0.28, 0.34], [0.03, 0.56, 0.1], WHITE)
      s.box('painted', [side * 0.33, 0.28, -0.3], [0.03, 0.56, 0.1], WHITE)
      s.at([side * 0.3, 0.2, 0], 0, () => s.box('painted', [0, 0, 0], [0.03, 0.11, 0.9], WHITE), 15)
    }
    if (!flask) return
    s.bar('gloss', [[0.37, 0.57, 0.2], [0.37, 0.76, 0.2], [0.37, 0.79, 0.2]], [0.045, 0.045, 0.028], '#3f6450', { sides: 9 })
    s.bar('gloss', [[0.37, 0.79, 0.2], [0.37, 0.85, 0.2]], 0.034, '#b9bcc0', { sides: 9 })
    s.bar('gloss', [[0.36, 0.57, 0.36], [0.36, 0.66, 0.36]], 0.04, '#e6e6e2', { sides: 9, ends: '#4a2c1c' })
    s.bar('gloss', [[0.4, 0.645, 0.36], [0.43, 0.63, 0.36], [0.43, 0.6, 0.36], [0.4, 0.585, 0.36]], 0.007, '#e6e6e2', { sides: 4, ends: '' })
  })
}

/** Somebody with nowhere to be, legs over the edge and a line in the water. */
function angler(s: Solid, still: boolean) {
  const [COAT, TROUSERS, SKIN, HAT, BOOTS] = ['#a8483c', '#3f4f78', '#c99a78', '#d8c9a6', '#4a3a2c']
  const foot = DECK
  s.at([ANGLER[0], foot, ANGLER[1]], -8, () => {
    const sides = Math.max(7, s.sides)
    // seated on the edge: a little bent over the rod
    s.loft('coat', [[0, 0, 0, 0.17, 0.13], [0, 0, 0.02, 0.19, 0.145]], TROUSERS, { sides })
    const ring = (y: number, z: number, wide: number, deep: number): Point[] => Array.from({ length: sides }, (_, j) => [Math.sin(j / sides * Math.PI * 2) * wide, y, z + Math.cos(j / sides * Math.PI * 2) * deep])
    s.skin('coat', [ring(0.02, -0.16, 0.2, 0.16), ring(0.14, -0.17, 0.205, 0.165), ring(0.34, -0.15, 0.2, 0.145), ring(0.5, -0.11, 0.215, 0.13), ring(0.575, -0.09, 0.19, 0.11), ring(0.625, -0.075, 0.13, 0.085), ring(0.665, -0.065, 0.075, 0.07)], COAT)
    s.bar('skin', [[0, 0.62, -0.06], [0, 0.74, -0.045]], 0.055, SKIN, { sides, ends: '' })
    s.skin('coat', [ring(0.63, -0.07, 0.085, 0.08), ring(0.69, -0.06, 0.08, 0.075)], '#8f3a30')
    s.ball('skin', [0, 0.79, -0.035], [0.082, 0.112, 0.095], SKIN, sides)
    s.ball('skin', [0, 0.78, 0.06], [0.018, 0.022, 0.02], SKIN, 6)
    s.ball('wood', [0, 0.8, -0.06], [0.087, 0.105, 0.088], '#4a3425', sides)
    s.skin('coat', [ring(0.832, -0.03, 0.18, 0.19), ring(0.856, -0.03, 0.1, 0.11), ring(0.93, -0.035, 0.085, 0.095), ring(0.955, -0.035, 0.05, 0.055)], HAT)
    s.skin('coat', [ring(0.85, -0.03, 0.02, 0.02), ring(0.828, -0.03, 0.18, 0.19)], '#a3977c')
    for (const side of [-1, 1]) {
      s.bar('coat', [[side * 0.1, 0.085, -0.14], [side * 0.115, 0.11, 0.14], [side * 0.12, 0.085, 0.36], [side * 0.12, 0.0, 0.43], [side * 0.115, -0.22, 0.4], [side * 0.11, -0.4, 0.37]], [0.095, 0.09, 0.075, 0.068, 0.062, 0.058], TROUSERS, { sides })
      s.bar('wood', [[side * 0.11, -0.33, 0.375], [side * 0.11, -0.47, 0.37]], [0.064, 0.056], BOOTS, { sides })
      s.ball('wood', [side * 0.11, -0.475, 0.44], [0.052, 0.045, 0.13], BOOTS, sides)
      const hand: Point = side < 0 ? [-0.02, 0.27, 0.27] : [0.045, 0.24, 0.17]
      s.ball('coat', [side * 0.19, 0.535, -0.1], [0.072, 0.075, 0.075], COAT, sides)
      s.bar('coat', [[side * 0.195, 0.53, -0.1], [side * 0.27, 0.36, -0.06], [side * 0.245, 0.27, 0.0], [hand[0] + side * 0.05, hand[1] + 0.005, hand[2] - 0.05]], [0.068, 0.06, 0.054, 0.042], COAT, { sides })
      s.ball('skin', hand, [0.038, 0.034, 0.045], SKIN, 7)
    }
    if (still) return
    const tip: Point = [-0.32, 1.45, 2.0]
    s.bar('wood', [[0.07, 0.2, 0.05], [0.03, 0.27, 0.2], [-0.1, 0.72, 0.85], [-0.22, 1.16, 1.5], tip], [0.015, 0.013, 0.01, 0.007, 0.004], '#5b3a24', { sides: 5 })
    s.bar('gloss', [[0.055, 0.19, 0.21], [0.09, 0.17, 0.21]], 0.035, '#b9bcc0', { sides: 8 })
  })
  if (still) return
  // the line, from the end of the rod to its float
  const RAD = -8 * Math.PI / 180
  const [tx, tz] = [-0.32 * Math.cos(RAD) + 2 * Math.sin(RAD), 0.32 * Math.sin(RAD) + 2 * Math.cos(RAD)]
  const from: Point = [ANGLER[0] + tx, foot + 1.45, ANGLER[1] + tz]
  s.bar('painted', Array.from({ length: 6 }, (_, i): Point => {
    const t = i / 5
    return [from[0] + (FLOAT[0] - from[0]) * t, from[1] + (LAKE + 0.06 - from[1]) * t - Math.sin(t * Math.PI) * 0.12, from[2] + (FLOAT[1] - from[2]) * t]
  }), 0.0025, '#d8d8d8', { sides: 3, ends: '' })
  s.ball('gloss', [FLOAT[0], LAKE + 0.03, FLOAT[1]], [0.035, 0.06, 0.035], (along) => (along > 0.5 ? '#c8442e' : '#eeeae0'), 8)
}

/** A trout clear of the water, bent like a bow. */
function trout(s: Solid) {
  s.at([TROUT[0], LAKE + 0.42, TROUT[1]], 62, () => {
    const back = (_: number, round: number) => (round > 0.1 && round < 0.4 ? '#5d6a4c' : round > 0.55 && round < 0.95 ? '#d9cfc0' : '#b98a84')
    s.loft('gloss', [[0, -0.12, -0.26, 0.008, 0.03], [0, -0.05, -0.18, 0.022, 0.042], [0, 0.01, -0.05, 0.04, 0.07], [0, 0.02, 0.06, 0.042, 0.072], [0, -0.02, 0.17, 0.034, 0.052], [0, -0.07, 0.25, 0.008, 0.014]], back, { sides: 10 })
    for (const way of [1, -1]) {
      const fin = (points: Point[], colour: string) => s.flat('gloss', way > 0 ? points : [...points].reverse(), colour)
      fin([[0, -0.12, -0.25], [0, -0.06, -0.39], [0, -0.15, -0.35], [0, -0.25, -0.36]], '#8d7a62')
      fin([[0, 0.08, 0.05], [0, 0.14, -0.03], [0, 0.07, -0.07]], '#77805f')
      fin([[0, -0.05, 0.02], [0, -0.12, -0.04], [0, -0.05, -0.05]], '#c08a72')
    }
  }, -38)
  // what it took with it
  const random = chance(3)
  for (let i = 0; i < 14; i++) s.ball('gloss', [TROUT[0] + (random() - 0.5) * 0.5, LAKE + 0.05 + random() * 0.38, TROUT[1] + (random() - 0.5) * 0.5], [0.012, 0.016, 0.012], '#dfe4ea', 4)
}

function canoe(s: Solid, fine: boolean) {
  s.at([CANOE.u, LAKE, CANOE.v], CANOE.turn, () => {
    const [n, sides] = [fine ? 16 : 8, fine ? 9 : 5]
    const hull = (inner: number) => Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n * 2 - 1
      const wide = (0.44 * (1 - Math.abs(t) ** 2.6) + 0.012) * inner
      const rim = 0.27 + 0.2 * Math.abs(t) ** 4
      const keel = -0.1 + 0.16 * Math.abs(t) ** 6 + (inner < 1 ? 0.03 : 0)
      return Array.from({ length: sides }, (_, j): Point => {
        const a = (j / (sides - 1) - 0.5) * Math.PI
        return [Math.sin(a) * wide, rim - Math.cos(a) ** 0.7 * (rim - keel), t * 2.5 + Math.sign(t) * Math.abs(t) ** 6 * Math.cos(a) * -0.09]
      })
    })
    s.skin('gloss', hull(1), '#a8483c', { closed: false })
    s.skin('wood', hull(0.95).map((row) => [...row].reverse()), '#a27a50', { closed: false })
    for (const side of [0, sides - 1]) s.bar('wood', hull(0.98).map((row) => row[side]), 0.02, '#8d6545', { sides: 5 })
    for (const z of [-1.25, 1.1]) s.box('wood', [0, 0.23, z], [0.72, 0.025, 0.24], '#b08c6a')
    s.box('wood', [0, 0.26, 0], [0.84, 0.03, 0.07], '#8d6545')
    s.bar('wood', [[0.18, 0.02, -0.9], [0.24, 0.27, 0.5]], 0.016, '#c9a064', { sides: 5 })
    s.ball('wood', [0.25, 0.3, 0.72], [0.08, 0.02, 0.24], '#c9a064', 7)
  })
}

const rope = (s: Solid, a: Point, b: Point, sag: number) => s.bar('painted', Array.from({ length: 8 }, (_, i): Point => {
  const t = i / 7
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (b[2] - a[2]) * t]
}), 0.013, '#cbbfa6', { sides: 4, ends: '' })

/** The dock with its platform, its lanterns, whoever is on it, and the canoe. */
export function dock(s: Solid, { lamps, whole }: Work, plain = false) {
  const fine = whole && !plain
  const random = chance(262)
  const { u, half, from, to } = DOCK
  const plank = (x: number, z: number, w: number, d: number) => s.box('wood', [x, DECK - 0.022 - random() * 0.006, z], [w, 0.045, d], PLANKS[Math.floor(random() * PLANKS.length)], plain ? 't' : '')
  const step = fine ? 0.155 : 0.5
  for (let v = from; v < to - 0.01; v += step) plank(u + (random() - 0.5) * 0.03, v + step / 2, half * 2, step - 0.014)
  for (let x = END.u0; x < END.u1 - 0.01; x += step) plank(x + step / 2, (END.v0 + END.v1) / 2 + (random() - 0.5) * 0.03, Math.min(step, END.u1 - x) - 0.014, END.v1 - END.v0)
  for (const side of [-1, 1]) s.box('wood', [u + side * (half - 0.18), DECK - 0.15, (from + to) / 2], [0.12, 0.2, to - from], '#7a5f48')
  for (const v of [END.v0 + 0.15, END.v1 - 0.12]) s.box('wood', [(END.u0 + END.u1) / 2, DECK - 0.15, v], [END.u1 - END.u0, 0.2, 0.12], '#7a5f48')
  for (const [x, z, lit] of PILES) {
    const top = DECK + 0.5 + random() * 0.06
    s.bar('wood', [[x, LAKE - 1.6, z], [x, LAKE + 0.14, z], [x, LAKE + 0.2, z], [x, top, z]], [0.155, 0.155, 0.15, 0.145], (along) => (along < 0.5 ? '#4b4034' : PILE), { ends: PALE, sawn: true })
    if (!lit) continue
    s.bar('gloss', [[x, top, z], [x, top + 0.035, z]], 0.1, IRON, { sides: 8 })
    s.bar('gloss', [[x, top + 0.29, z], [x, top + 0.34, z], [x, top + 0.4, z]], [0.115, 0.09, 0.02], IRON, { sides: 8 })
    for (let i = 0; i < 4; i++) s.bar('gloss', [[x + Math.cos(i * 1.571 + 0.78) * 0.09, top, z + Math.sin(i * 1.571 + 0.78) * 0.09], [x + Math.cos(i * 1.571 + 0.78) * 0.09, top + 0.3, z + Math.sin(i * 1.571 + 0.78) * 0.09]], 0.008, IRON, { sides: 4, ends: '' })
    s.bar('ember', [[x, top + 0.04, z], [x, top + 0.28, z]], 0.07, '#ffb45e', { sides: 8 })
    if (!plain) lamps.push({ u: x, v: z, y: top + 0.17, round: true })
  }
  angler(s, plain)
  canoe(s, fine)
  if (plain) return
  trout(s)
  chair(s, [-6.9, 33.3], 8, true)
  chair(s, [-5.3, 33.2], -14, false)
  // a tackle box, a net and a pail beside the angler
  s.box('gloss', [-7.35, DECK + 0.1, 34.75], [0.4, 0.2, 0.22], '#4f6a5c')
  s.bar('gloss', [[-8.95, DECK, 34.6], [-8.95, DECK + 0.27, 34.6]], [0.11, 0.145], '#b9bcc0', { sides: 10, ends: '#3c4a52' })
  rope(s, [-6.05, DECK + 0.36, 25], [CANOE.u + 0.22, LAKE + 0.42, CANOE.v - 2.35], 0.2)
  // the plane is moored by two lines
  for (const [x, z, off] of [[-3.82, 28.6, -2.3], [END.u1 + 0.14, END.v1 - 0.25, 1.4]]) {
    const a = PLANE.turn * Math.PI / 180
    rope(s, [x, DECK + 0.3, z], [PLANE.u - 1.3 * Math.cos(a) + off * Math.sin(a), LAKE + 0.5, PLANE.v + 1.3 * Math.sin(a) + off * Math.cos(a)], 0.16)
  }
}
