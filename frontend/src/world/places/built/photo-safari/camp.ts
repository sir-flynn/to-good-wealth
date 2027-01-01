import { Color, Vector3 } from 'three'
import { smooth } from '../../kit/noise'
import { chance } from '../../kit/random'
import type { Work } from '../kind'
import { Clay, stand, type Three, tone } from './Clay'
import { boulder } from './kopje'
import { CANVAS, CANVAS_IN, DARK_TIMBER, FIRE, heading, IRON, LINEN, LODGE, LOOSE, PLUM, TENT, TENTS, TIMBER } from './measures'

/** Heights over the ground: the deck, and over the deck: eaves and ridge of the room, and of the second roof over it. */
const DECK = 0.6
const [WALL, RIDGE, EAVES, FLY] = [2.25, 3.35, 2.1, 3.95]
/** Half the width of the deck, the room and the fly, and where each begins and ends, the front being +z. */
const [WIDE, ROOM, SPAN] = [3.5, 2.7, 3.45]
const [REAR, DOOR] = [-5.4, 1.9]

export function lantern(clay: Clay, [x, y, z]: Three, size = 1) {
  clay.within(stand([x, y, z], 0.4, size), () => {
    clay.turned('plain', [0, 0], [[0.085, 0], [0.09, 0.05], [0.06, 0.075]], IRON, 12)
    clay.turned('wick', [0, 0], [[0.052, 0.07], [0.07, 0.13], [0.066, 0.2], [0.045, 0.24]], '#f0d8a8', 12)
    clay.turned('plain', [0, 0], [[0.05, 0.235], [0.075, 0.25], [0.04, 0.3], [0.045, 0.33], [0, 0.345]], IRON, 12)
    clay.tube('plain', [[-0.085, 0.04, 0, 0.007], [-0.1, 0.2, 0, 0.007], [0, 0.44, 0, 0.007], [0.1, 0.2, 0, 0.007], [0.085, 0.04, 0, 0.007]], IRON, 5, 14)
  })
}

/** The roof over everything: two sheets that sag between three poles, and a hem that hangs from them. */
function fly(clay: Clay) {
  const [back, front] = [-6.1, 6.15]
  const ridge = (z: number) => FLY - 0.2 * Math.sin((z - back) / (front - back) * Math.PI * 2) ** 2
  const top = (x: number, z: number) => { const t = x / SPAN; return ridge(z) + (EAVES - ridge(z)) * (t + 0.13 * Math.sin(t * Math.PI)) - 0.07 * t * Math.sin((z - back) / (front - back) * Math.PI * 4) ** 2 }
  for (const side of [-1, 1]) {
    for (const face of [1, -1]) clay.skin('tent', 10, 24, (p, q, out) => { // out and under
      const x = SPAN * p
      const z = back + (front - back) * (side * face > 0 ? 1 - q : q)
      return out.set(side * x, DECK + top(x, z) - (face < 0 ? 0.02 : 0), z)
    }, face > 0 ? CANVAS : CANVAS_IN, [3.9, 12])
    clay.skin('tent', 44, 1, (p, q, out) => { const z = back + (front - back) * p; return out.set(side * (SPAN + 0.01), DECK + top(SPAN, z) - q * (0.17 + 0.05 * Math.abs(Math.sin(p * 69))), z) }, '#b9a67e', [12, 0.2])
    // poles and guys
    for (const z of [back + 0.15, -2.1, 2, front - 0.15]) {
      const foot = Math.abs(z) < 5 ? DECK : z > 0 ? DECK : 0
      clay.bar('plain', [side * (SPAN - 0.06), foot, z], [side * (SPAN - 0.06), DECK + top(SPAN, z) + 0.1, z], 0.034, DARK_TIMBER, 7)
      const peg: Three = [side * (SPAN + 1.9), 0, z + Math.sign(z) * 0.35]
      clay.bar('canvas', [side * SPAN, DECK + top(SPAN, z), z], peg, 0.009, '#d9cfb6', 4)
      clay.bar('plain', [peg[0] + side * 0.05, 0.1, peg[2]], [peg[0] - side * 0.1, -0.4, peg[2]], 0.02, '#9c7d5c', 5)
    }
  }
  clay.tube('plain', [[0, DECK + ridge(back) - 0.07, back + 0.05, 0.035], [0, DECK + ridge(0) - 0.07, 0, 0.035], [0, DECK + ridge(front) - 0.07, front - 0.05, 0.035]], DARK_TIMBER, 7, 12)
  for (const z of [back + 0.15, front - 0.15]) clay.bar('plain', [0, z > 0 ? DECK : 0, z], [0, DECK + FLY + 0.16, z], 0.045, DARK_TIMBER, 8)
  for (const side of [-1, 1]) clay.bar('canvas', [0, DECK + FLY + 0.05, front - 0.15], [side * 1.7, 0, front + 3], 0.009, '#d9cfb6', 4)
}

/** The room: walls of canvas inside and out, its roof, and the front with its flaps tied back. */
function room(clay: Clay, open: boolean) {
  const shade = '#b8a47b'
  for (const face of [1, -1]) {
    const inside = face < 0
    const [hue, off] = [inside ? CANVAS_IN : shade, inside ? -0.02 : 0]
    for (const side of [-1, 1]) {
      const walk = (p: number) => REAR + (DOOR - REAR) * (side * face > 0 ? 1 - p : p)
      clay.skin('tent', 24, 4, (p, q, out) => out.set(side * (ROOM + off + 0.045 * Math.sin(q * Math.PI) * Math.sin(walk(p) * 2.6) ** 2), DECK + WALL * q, walk(p)), hue, [7.3, 2.2])
      clay.skin('tent', 8, 12, (p, q, out) => { const z = REAR + (DOOR - REAR) * (side * face > 0 ? 1 - q : q); return out.set(side * (ROOM + 0.1) * p, DECK + RIDGE + off + (WALL - RIDGE) * (p + 0.06 * Math.sin(p * Math.PI)), z) }, inside ? '#dcc096' : shade, [3, 7.3])
    }
    clay.skin('tent', 12, 6, (p, q, out) => { const x = (p - 0.5) * 2 * ROOM * -face; return out.set(x, DECK + (WALL + (RIDGE - WALL) * (1 - Math.abs(x) / ROOM)) * q, REAR - off) }, hue, [5.4, 3])
    // above the door
    const head = open ? 2.3 : 2.1
    clay.skin('tent', 12, 2, (p, q, out) => { const x = (p - 0.5) * 2 * ROOM * face; const high = Math.max(head + 0.02, WALL + 0.05 + (RIDGE - WALL) * (1 - Math.abs(x) / ROOM)); return out.set(x, DECK + head + (high - head) * q, DOOR + off) }, hue, [5.4, 1])
  }
  for (const side of [-1, 1]) {
    // a flap, gathered to the side by a strap at the height of a hand
    const edge = (y: number) => (open ? 2.02 + 0.45 * Math.exp(-(((y - 1.05) / 0.42) ** 2)) - 0.7 * smooth(1.2, 2.3, y) : 0.12 + 0.16 * Math.exp(-(((y - 0.4) / 0.5) ** 2)))
    for (const face of [1, -1]) clay.skin('tent', 18, 9, (p, q, out) => {
      const y = 2.3 * q
      const t = side * face > 0 ? p : 1 - p
      const x = edge(y) + (ROOM - edge(y)) * t
      return out.set(side * x, DECK + y, DOOR + 0.02 * face + (open ? 0.075 : 0.03) * Math.sin(t * 19) * (1 - t * 0.6))
    }, face > 0 ? CANVAS : CANVAS_IN, [1.4, 2.3])
    if (open) clay.tube('canvas', [[side * 2.42, DECK + 1.07, DOOR + 0.1, 0.02], [side * 2.56, DECK + 1.05, DOOR + 0.11, 0.024], [side * 2.7, DECK + 1.12, DOOR + 0.05, 0.02]], '#7a5038', 6, 5)
  }
}

function deck(clay: Clay) {
  clay.face('boards', [[WIDE, DECK, -6.1], [-WIDE, DECK, -6.1], [-WIDE, DECK, 6.35], [WIDE, DECK, 6.35]], TIMBER)
  for (const [a, b] of [[[-WIDE, 6.35], [WIDE, 6.35]], [[WIDE, 6.35], [WIDE, -6.1]], [[WIDE, -6.1], [-WIDE, -6.1]], [[-WIDE, -6.1], [-WIDE, 6.35]]]) clay.face('boards', [[a[0], DECK - 0.19, a[1]], [b[0], DECK - 0.19, b[1]], [b[0], DECK, b[1]], [a[0], DECK, a[1]]], '#7a5a41')
  clay.face('plain', [[-WIDE, DECK - 0.19, -6.1], [WIDE, DECK - 0.19, -6.1], [WIDE, DECK - 0.19, 6.35], [-WIDE, DECK - 0.19, 6.35]], '#2e241c')
  for (const x of [-3.3, -1.1, 1.1, 3.3]) for (const z of [-5.9, -3, 0, 3, 6.15]) clay.box('boards', [x - 0.08, -0.4, z - 0.08], [x + 0.08, DECK - 0.19, z + 0.08], DARK_TIMBER, 'tb')
  for (let i = 0; i < 3; i++) clay.box('boards', [-1, DECK - 0.24 - i * 0.18, 6.35 + i * 0.32], [1, DECK - 0.17 - i * 0.18, 6.72 + i * 0.32], TIMBER)
  for (const x of [-0.9, 0.9]) for (let i = 0; i < 3; i++) clay.box('boards', [x - 0.04, -0.3, 6.45 + i * 0.32], [x + 0.04, DECK - 0.24 - i * 0.18, 6.65 + i * 0.32], DARK_TIMBER, 'tb')
}

/** A bed with better sheets than home. */
function bed(clay: Clay) {
  const [x, z] = [1.02, -4.9]
  clay.box('boards', [-x - 0.05, DECK + 0.1, z], [x + 0.05, DECK + 0.38, z + 2.2], '#5f4230')
  for (const a of [-x, x]) for (const b of [z + 0.06, z + 2.12]) clay.box('boards', [a - 0.06, DECK, b - 0.06], [a + 0.06, DECK + 0.5, b + 0.06], DARK_TIMBER, 'b')
  clay.box('boards', [-x - 0.1, DECK + 0.3, z - 0.06], [x + 0.1, DECK + 1.15, z], '#6a4a35')
  // mattress and sheet, its edge rounded; then the turned-down sheet and the plum blanket that hangs over the sides
  const over = (wide: number, high: number, from: number, to: number, hang: number, colour: string, fold: number) => clay.skin('canvas', 30, 18, (p, q, out) => {
    const s = (p - 0.5) * 2
    const reach = wide + hang
    const d = Math.abs(s) * reach
    const sheet = d < wide ? 0 : d - wide
    const zz = to + (from - to) * q
    return out.set(Math.sign(s) * (Math.min(d, wide) + (sheet > 0 ? 0.03 + fold * 0.02 * Math.sin(zz * 21) : 0)), DECK + high - sheet + (sheet ? 0 : 0.014 * Math.sin(zz * 7 + s * 5) * fold - 0.03 * Math.abs(s) ** 8), zz)
  }, colour, [2.6, 2])
  over(x - 0.02, 0.7, z + 0.02, z + 2.17, 0.22, LINEN, 1)
  clay.box('canvas', [-x + 0.02, DECK + 0.4, z + 2.12], [x - 0.02, DECK + 0.69, z + 2.18], LINEN)
  over(x + 0.01, 0.735, z + 0.95, z + 2.2, 0.42, PLUM, 1.4)
  clay.skin('canvas', 20, 1, (p, q, out) => out.set((p - 0.5) * 2 * (x + 0.03), DECK + 0.735 - q * 0.4, z + 2.21 + 0.02 * Math.sin(p * 40)), PLUM, [2, 0.4])
  over(x + 0.015, 0.765, z + 0.7, z + 1.06, 0.4, '#efe9dc', 1)
  over(x + 0.02, 0.75, z + 1.55, z + 2.06, 0.3, '#b98a4e', 1) // a throw across its foot, with two bands
  for (const far of [1.64, 1.9]) over(x + 0.025, 0.756, z + far, z + far + 0.07, 0.3, '#efe9dc', 1)
  for (const side of [-1, 1]) {
    for (const [up, back, colour] of [[0.9, 0.24, LINEN], [0.88, 0.46, '#e0d6c2']] as const) clay.within(stand([side * 0.49, DECK + up, z + back], 0, 1, -0.75), () => clay.skin('canvas', Math.round(24 / clay.fine ** 0.7), Math.round(12 / clay.fine ** 0.7), (p, q, out) => {
      const [a, b] = [p * 6.283, (q - 0.5) * 3.1416]
      const square = (value: number) => Math.sign(value) * Math.abs(value) ** 0.62
      return out.set(-square(Math.sin(a)) * square(Math.cos(b)) * 0.4, Math.sin(b) * 0.1, -square(Math.cos(a)) * square(Math.cos(b)) * 0.26)
    }, colour, [1.2, 0.4], true))
    clay.ball('canvas', [side * 0.3, DECK + 0.9, z + 0.66], [0.2, 0.13, 0.08], side > 0 ? '#a9744a' : PLUM, 20)
    // a table on either side, with a lamp
    clay.box('boards', [side * 1.5 - 0.26, DECK + 0.5, z + 0.06], [side * 1.5 + 0.26, DECK + 0.56, z + 0.52], '#6a4a35')
    for (const a of [-0.22, 0.22]) for (const b of [0.1, 0.48]) clay.box('boards', [side * 1.5 + a - 0.02, DECK, z + b - 0.02], [side * 1.5 + a + 0.02, DECK + 0.5, z + b + 0.02], DARK_TIMBER, 'b')
    clay.turned('gilt', [side * 1.5, z + 0.3], [[0.08, DECK + 0.56], [0.08, DECK + 0.59], [0.022, DECK + 0.62], [0.05, DECK + 0.72], [0.018, DECK + 0.84], [0.018, DECK + 0.94]], '#a98448', 12)
    clay.turned('wick', [side * 1.5, z + 0.3], [[0.19, DECK + 0.9], [0.12, DECK + 1.16]], '#f4e2ba', 16)
    clay.turned('wick', [side * 1.5, z + 0.3], [[0.12, DECK + 1.16], [0, DECK + 1.16]], '#f4e2ba', 16)
  }
}

const RUG = ['#7a3f3a', '#caa46a', '#5a3a4a', '#caa46a']
function furniture(clay: Clay) {
  bed(clay)
  for (let i = 0; i < 9; i++) clay.face('canvas', [[-1.5, DECK + 0.012, -1.0 - i * 0.18], [-1.5, DECK + 0.012, -0.82 - i * 0.18], [1.5, DECK + 0.012, -0.82 - i * 0.18], [1.5, DECK + 0.012, -1.0 - i * 0.18]], i === 0 || i === 8 ? RUG[1] : RUG[i % 4])
  // the trunk at the foot, bound in brass
  clay.box('boards', [-0.62, DECK, -2.52], [0.62, DECK + 0.42, -2.04], '#5d4030')
  for (const x of [-0.5, 0.5]) clay.box('gilt', [x - 0.025, DECK, -2.53], [x + 0.025, DECK + 0.428, -2.03], '#a98448')
  clay.ball('canvas', [0.2, DECK + 0.47, -2.28], [0.22, 0.05, 0.15], '#8b957a', 10)
  for (const side of [-1, 1]) lantern(clay, [side * 3.2, DECK, 6.05], 1.25)
  // the frame that carries the room: rafters, uprights, and a rail along either wall, with a hat on it
  const beam = (a: Three, b: Three, thick = 0.032) => clay.bar('plain', a, b, thick, '#7a5a41', 8)
  beam([0, DECK + RIDGE - 0.1, REAR + 0.05], [0, DECK + RIDGE - 0.1, DOOR - 0.05], 0.04)
  for (const z of [REAR + 0.1, -3, -0.55, DOOR - 0.1]) for (const side of [-1, 1]) {
    beam([side * (ROOM - 0.08), DECK, z], [side * (ROOM - 0.08), DECK + WALL - 0.02, z])
    beam([side * (ROOM - 0.08), DECK + WALL - 0.02, z], [0, DECK + RIDGE - 0.1, z])
  }
  for (const side of [-1, 1]) {
    beam([side * (ROOM - 0.1), DECK + 1.72, REAR + 0.1], [side * (ROOM - 0.1), DECK + 1.72, DOOR - 0.1], 0.02)
    // a window of net with its flap rolled up over it
    for (const z of [-4.2, -1.8]) {
      const at = (high: number, along: number): Three => [side * (ROOM - 0.05), DECK + high, z + along * side]
      clay.face('tent', [at(0.85, 0.5), at(0.85, -0.5), at(1.6, -0.5), at(1.6, 0.5)], '#f3dcae')
      for (const [a, b] of [[at(0.85, -0.5), at(1.6, -0.5)], [at(0.85, 0.5), at(1.6, 0.5)], [at(0.85, -0.5), at(0.85, 0.5)], [at(0.85, 0), at(1.6, 0)]]) clay.bar('canvas', a, b, 0.018, '#a98a5c', 5)
      clay.tube('canvas', [[...at(1.63, -0.54), 0.05], [...at(1.62, 0), 0.055], [...at(1.63, 0.54), 0.05]], CANVAS, 9, 8)
    }
  }
  const peg = ROOM - 0.16
  clay.within(stand([peg - 0.02, DECK + 1.7, -1], 0, 1, 0, 1.25), () => { clay.turned('canvas', [0, 0], [[0.2, 0], [0.1, 0.02], [0.095, 0.1], [0, 0.11]], '#cdb98f', 18); clay.turned('canvas', [0, 0], [[0.1, 0.02], [0.2, -0.003]], '#a98f66', 18) })
  // a washstand with a basin and a jug
  clay.box('boards', [1.95, DECK + 0.74, 0.5], [2.5, DECK + 0.79, 1.25], '#6a4a35')
  for (const a of [2, 2.45]) for (const b of [0.55, 1.2]) clay.box('boards', [a - 0.02, DECK, b - 0.02], [a + 0.02, DECK + 0.74, b + 0.02], DARK_TIMBER, 'b')
  clay.turned('steel', [2.2, 0.75], [[0.08, DECK + 0.79], [0.19, DECK + 0.91], [0.2, DECK + 0.91], [0.17, DECK + 0.89], [0.07, DECK + 0.81], [0, DECK + 0.81]], '#e6e0d2', 18)
  clay.turned('steel', [2.25, 1.08], [[0.07, DECK + 0.79], [0.1, DECK + 0.9], [0.05, DECK + 1.06], [0.065, DECK + 1.1], [0, DECK + 1.08]], '#e6e0d2', 14)
  clay.box('boards', [-0.28, DECK + 0.42, 3.3], [0.28, DECK + 0.46, 3.8], '#6a4a35')
  for (const a of [-0.24, 0.24]) for (const b of [3.34, 3.76]) clay.box('boards', [a - 0.02, DECK, b - 0.02], [a + 0.02, DECK + 0.42, b + 0.02], DARK_TIMBER, 'b')
}

/** A folding chair of canvas and ash, looking to +z. */
function chair(clay: Clay, cloth: string) {
  for (const x of [-0.3, 0.3]) {
    clay.bar('plain', [x, 0.62, 0.24], [x, 0.02, -0.22], 0.016, '#8d6a4c', 5)
    clay.bar('plain', [x, 0.02, 0.24], [x, 0.94, -0.3], 0.016, '#8d6a4c', 5)
    clay.box('boards', [x - 0.03, 0.62, -0.24], [x + 0.03, 0.65, 0.28], TIMBER)
  }
  for (const [y, z] of [[0.02, 0.24], [0.02, -0.22], [0.42, 0.1]]) clay.bar('plain', [-0.3, y, z], [0.3, y, z], 0.012, '#8d6a4c', 5)
  for (const face of [1, -1]) {
    clay.skin('canvas', 6, 4, (p, q, out) => out.set((p - 0.5) * 0.6 * face, 0.42 - 0.05 * Math.sin(p * 3.14) - (face < 0 ? 0.012 : 0), 0.24 - q * 0.44), cloth, [0.6, 0.45])
    clay.skin('canvas', 6, 3, (p, q, out) => out.set((p - 0.5) * 0.62 * face, 0.66 + q * 0.28, -0.14 - q * 0.17 - 0.05 * Math.sin(p * 3.14) - (face < 0 ? 0.012 : 0)), cloth, [0.6, 0.3])
  }
}

function fireside(work: Work, clay: Clay) {
  const { to, at } = work
  const [u, v] = FIRE
  const random = chance(9)
  const y = at(u, v)
  clay.within(stand([u, y, v]), () => {
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * 6.283
      const size = 0.15 + random() * 0.06
      boulder(clay, [Math.sin(a) * 0.6, 0.06, Math.cos(a) * 0.6], [size, size * 0.72, size * 0.9], i * 3.1, 8, '#8f857a')
    }
    clay.turned('plain', [0, 0], [[0.52, 0.035], [0, 0.05]], '#3a3431', 14)
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05 + 0.3
      clay.bar('bark', [Math.sin(a) * (i % 2 ? 0.62 : 0.44), 0.08, Math.cos(a) * (i % 2 ? 0.62 : 0.44)], [-Math.sin(a) * 0.06, 0.3 - i * 0.02, -Math.cos(a) * 0.06], 0.045, '#4a3c34', 7)
    }
    for (let i = 0; i < 14; i++) clay.ball('wick', [(random() - 0.5) * 0.55, 0.06 + random() * 0.05, (random() - 0.5) * 0.55], [0.05, 0.035, 0.045], '#c2461a', 5)
  })
  // three chairs round it, open towards whoever arrives, and a small table
  for (const [towards, colour] of [[238, '#a9744a'], [292, CANVAS], [346, '#7c8468']] as const) {
    const a = heading(towards)
    const [x, z] = [u + Math.sin(a) * 2.05, v + Math.cos(a) * 2.05]
    clay.within(stand([x, at(x, z), z], a + Math.PI + (random() - 0.5) * 0.3, 1.06), () => chair(clay, colour))
  }
  const a = heading(266)
  const [x, z] = [u + Math.sin(a) * 2.2, v + Math.cos(a) * 2.2]
  clay.within(stand([x, at(x, z), z], 0.5), () => {
    clay.box('boards', [-0.34, 0.5, -0.24], [0.34, 0.53, 0.24], TIMBER)
    for (const p of [-0.28, 0.28]) { clay.bar('plain', [p, 0.02, -0.2], [p, 0.5, 0.2], 0.014, '#8d6a4c', 5); clay.bar('plain', [p, 0.02, 0.2], [p, 0.5, -0.2], 0.014, '#8d6a4c', 5) }
    for (const [p, q] of [[-0.22, 0.1], [-0.08, -0.1], [0.06, 0.12]]) clay.turned('steel', [p, q], [[0.038, 0.53], [0.042, 0.62], [0.036, 0.62], [0.034, 0.56], [0, 0.56]], '#c9c4b8', 10)
    clay.turned('steel', [0.22, -0.04], [[0.05, 0.53], [0.05, 0.76], [0.034, 0.79], [0.036, 0.85], [0, 0.85]], '#8b957a', 12)
  })
  const sheet = new Clay()
  sheet.put(LOOSE.flame, [[-1, 0], [1, 0], [1, 1], [-1, 1]].map(([p, q]) => ({ at: new Vector3(p, q, 0), light: new Vector3(0, 1, 0), colour: tone('#ffffff'), s: p, t: q })), [0, 1, 2, 0, 2, 3])
  to.crowd(to.shape('flame', () => sheet.shapes().get(LOOSE.flame)!), [[0, 0, 0.95], [-0.16, 0.1, 0.66], [0.17, -0.06, 0.74], [0.05, 0.16, 0.5]].map(([p, q, size]) => ({ at: [u + p, y + 0.06, v + q], size })), { name: 'flames', frame: 'building', finish: LOOSE.flame })
}

export function camp(work: Work) {
  const { to, at, whole, detail } = work
  const fine = whole ? 1 : detail.shadows ? 0.52 : 0.4
  const clay = new Clay(fine)
  const [u, v] = TENT.at
  clay.within(stand([u, at(u, v), v], heading(TENT.towards)), () => {
    deck(clay)
    fly(clay)
    room(clay, true)
    furniture(clay)
    for (const [x, turn, cloth] of [[-1.15, 0.25, CANVAS], [1.15, -0.25, '#7c8468']] as const) clay.within(stand([x, DECK, 3.5], turn, 1.08), () => chair(clay, cloth))
  })
  fireside(work, clay)
  clay.raise(to, 'own camp')
  // three smaller ones of the same cloth, shut for the evening
  const small = new Clay(fine * 0.5)
  deck(small)
  fly(small)
  room(small, false)
  for (const side of [-1, 1]) lantern(small, [side * 1.3, DECK, 4.6], 1.4)
  for (const [finish, shape] of small.shapes()) to.crowd(to.shape(`small tent ${finish}`, () => shape), TENTS.map(({ at: [a, b], towards }) => ({ at: [a, at(a, b), b], turn: heading(towards), size: 0.74 })), { name: `own small tents ${finish}`, frame: 'building', finish, casts: true, receives: true })
  // and the low roofs of another camp, far down the valley
  const roof = new Clay()
  for (const side of [-1, 1]) roof.skin('tent', 2, 2, (p, q, out) => out.set(side * 4.4 * p, 4.4 - 2.3 * p - 0.3 * Math.sin(p * 3.14), 7 * (side > 0 ? 1 - 2 * q : 2 * q - 1)), CANVAS, [4, 14])
  for (const z of [-5, 5]) roof.box('plain', [-3.4, 0, z - 0.1], [3.4, 2.2, z + 0.1], '#7c6c50')
  for (const [finish, shape] of roof.shapes()) to.crowd(to.shape(`far roof ${finish}`, () => shape), LODGE.map(([a, b], i) => ({ at: [a, at(a, b) - 0.3, b], turn: 1 + i * 0.5, colour: new Color(1, 1, 1) })), { name: `far roofs ${finish}`, frame: 'building', finish })
}
