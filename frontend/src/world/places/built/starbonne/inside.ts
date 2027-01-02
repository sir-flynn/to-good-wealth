import { Color } from 'three'
import type { Kit } from '../../kit/building/Kit'
import type { Work } from '../kind'
import { Baker } from './bake'
import { bed, bowl, chair, curtain, drum, paddles, picture, shelves, sofa, table, turned, vase } from './furnish'
import { put } from './house'
import { BACK, CEILING, FIRST, FRAME, GROUND, POOL, SECOND, SLAB, STOREYS } from './measures'

// What is seen through the glass. Below, one long room to eat, sit and cook in; over it, behind the fire, a dark library with a bar; and at
// the top two bedrooms with a study between them. Each has lamps of its own, with quieter corners between their pools of light.

const [WARM, AMBER, FLAME, TEAL] = ['#ffc48c', '#ffad62', '#ff8a30', '#4fd0d8']
/** What divides the top floor: a wall on either side of the study. */
const WALLS = [-6.7, 4] as const

/** Lamps that are seen: a shade at a spot, on a foot or a wire, how wide it is and how strongly it shines. */
const SHADES: readonly { at: readonly [u: number, v: number]; from: number; y: number; wide: number; power: number; storey: 0 | 1 | 2 }[] = [
  { at: [-4.75, -9.9], from: GROUND, y: 1.5, wide: 0.25, power: 1.15, storey: 0 }, { at: [2.1, -10.5], from: GROUND + 0.62, y: 1.1, wide: 0.19, power: 0.75, storey: 0 },
  { at: [-7.5, -8.1], from: 3.04, y: 1.75, wide: 0.17, power: 0.6, storey: 0 }, { at: [-6.6, -8.1], from: 3.04, y: 1.75, wide: 0.17, power: 0.6, storey: 0 },
  ...[5.8, 6.8, 7.8].map((u) => ({ at: [u, -8.05], from: 3.04, y: 1.95, wide: 0.13, power: 0.45, storey: 0 } as const)),
  { at: [-6.8, -9.6], from: FIRST, y: FIRST + 1.35, wide: 0.22, power: 0.8, storey: 1 }, { at: [1.3, -10.4], from: FIRST + 0.55, y: FIRST + 1, wide: 0.18, power: 0.7, storey: 1 }, { at: [10.6, -9.8], from: FIRST, y: FIRST + 1.4, wide: 0.22, power: 0.8, storey: 1 },
  { at: [-11.2, -11.2], from: SECOND + 0.5, y: SECOND + 0.9, wide: 0.17, power: 0.9, storey: 2 }, { at: [-7.5, -11.2], from: SECOND + 0.5, y: SECOND + 0.9, wide: 0.17, power: 0.9, storey: 2 },
  { at: [6, -11.2], from: SECOND + 0.5, y: SECOND + 0.9, wide: 0.17, power: 1, storey: 2 }, { at: [9.9, -11.2], from: SECOND + 0.5, y: SECOND + 0.9, wide: 0.17, power: 1, storey: 2 }, { at: [11.7, -6.6], from: SECOND, y: SECOND + 1.45, wide: 0.23, power: 0.8, storey: 2 },
  ...([[-2.1, 9.35], [-1.35, 8.95], [-0.6, 9.5]] as const).map(([u, y]) => ({ at: [u, -7.8], from: CEILING - 0.05, y, wide: 0.17, power: 0.7, storey: 2 } as const)),
]

/** The light of every room and of whatever shines out of it. */
export function light(baker: Baker) {
  const [ground, first, second] = STOREYS
  const within = ({ u, y, front }: (typeof STOREYS)[number]) => ({ low: [u[0] - 0.02, y[0] - 0.1, BACK - 0.02], high: [u[1] + 0.02, y[1] + 0.08, front + 0.1] } as const)
  baker.room({ ...within(ground), fill: WARM, strength: 0.05, open: [0.16, 0.62] })
  baker.room({ ...within(first), fill: AMBER, strength: 0.05, open: [0.12, 0.5] })
  baker.room({ ...within(second), fill: WARM, strength: 0.06, open: [0.16, 0.62] })
  // the spaces before the glass, under a floor or the roof
  for (const [y, u] of [[[-0.1, 3.1], [-11, 13.8]], [[FIRST - 0.05, SECOND - SLAB + 0.1], [-13.4, 14.7]], [[SECOND - 0.05, CEILING + 0.1], [-15, 15.8]]] as const) baker.room({ low: [u[0], y[0], -5], high: [u[1], y[1], -1], open: [0.5, 0.95] })

  /** Between which walls of the top floor a spot lies. */
  const top = (u: number) => {
    const { low, high } = within(second)
    return { low: [u > WALLS[1] ? WALLS[1] : u > WALLS[0] ? WALLS[0] : low[0], low[1], low[2]], high: [u < WALLS[0] ? WALLS[0] : u < WALLS[1] ? WALLS[1] : high[0], high[1], high[2]] } as const
  }
  for (const { at: [u, v], y, wide, power, storey } of SHADES) baker.lamp({ from: [u, y + wide * 0.6, v + 0.02], colour: storey === 1 ? AMBER : WARM, power, soft: 0.22, ...(storey === 2 ? top(u) : within(STOREYS[storey])) })
  // small ones let into the ceilings: over the low table, on the pictures, down the shelves, and along the kitchen wall
  for (const [u, v, power] of [[-1.3, -7.2, 0.8], [-1.4, -10.6, 1.1], [3.3, -10.5, 0.8], [-7, -10.8, 0.8], [9.2, -6.4, 0.5]] as const) baker.lamp({ from: [u, 2.95, v], colour: WARM, power: power * 1.25, soft: 0.3, ...within(ground) })
  baker.lamp({ from: [4.8, 1.5, -11], to: [8.6, 1.5, -11], colour: WARM, power: 0.7, soft: 0.12, ...within(ground) })
  baker.lamp({ from: [-9.5, 0.3, -6.6], to: [-9.5, 2.4, -9], colour: WARM, power: 0.5, soft: 0.3, ...within(ground) })
  for (const [u, v, power] of [[-9.6, -10.5, 0.8], [-1.6, -10.6, 0.9], [7.2, -10.6, 0.9]] as const) baker.lamp({ from: [u, 6.2, v], colour: AMBER, power, soft: 0.3, ...within(first) })
  for (const [u, v, power] of [[-9.3, -10.6, 0.8], [-5.4, -10.5, 0.8], [-1.3, -10.5, 1], [2.8, -10.5, 0.8], [8, -10.6, 0.8], [-11.4, -5.9, 0.9], [-6.2, -5.9, 0.7], [4.6, -5.9, 0.9], [11.2, -5.9, 0.9]] as const) baker.lamp({ from: [u, 10.35, v], colour: WARM, power, soft: 0.35, ...top(u) })

  // out of the rooms: over the terrace and the loungers, over the balconies, and up under the cedar of the eaves
  baker.lamp({ from: [-9.5, 1.7, -5.2], to: [9.5, 1.7, -5.2], colour: WARM, power: 9, soft: 3, low: [-16, -0.2, -4.7], high: [20, 3.2, 1.6] })
  baker.lamp({ from: [-11.5, 5, -5], to: [11, 5, -5], colour: AMBER, power: 1.8, soft: 2, low: [-15, FIRST - 0.1, -4.5], high: [16, 6.6, EDGE_OUT] })
  baker.lamp({ from: [-12, 8.4, -5.4], to: [12, 8.4, -5.4], colour: WARM, power: 9, soft: 2.4, low: [-15.1, SECOND - 0.1, -5.1], high: [15.9, CEILING + 0.1, EDGE_OUT] })
  baker.lamp({ from: [5, 10.5, -1.5], to: [15.4, 10.5, -1.5], colour: WARM, power: 2.2, soft: 0.25, low: [4.2, 3, -5], high: [15.9, CEILING + 0.1, -1] })
  // the fire, which reaches the timber round it and the walnut behind
  const { u: [l, r], y: [low, high] } = FRAME
  baker.lamp({ from: [-5.5, low + 0.95, 0.2], to: [2.9, low + 0.95, 0.2], colour: FLAME, power: 9, soft: 0.7, low: [l + 0.3, low + 0.4, BACK - 0.1], high: [r - 0.3, high - 0.3, 0.72] })
  baker.lamp({ from: [l, low, 1], to: [r, low, 1], colour: WARM, power: 2.6, soft: 0.5, low: [l - 3, -0.2, 0], high: [r + 3, low + 0.02, 3] }) // the line of light, on the paving under it
  baker.lamp({ from: [l, high, 1], to: [r, high, 1], colour: WARM, power: 0.9, soft: 0.5, low: [l - 0.1, low - 0.1, 0.6], high: [r + 0.1, high + 0.1, 0.72] })
  // the pool, from below
  baker.lamp({ from: [POOL.u[0] + 1, -1.2, 4], to: [POOL.u[1] - 1, -1.2, 4], colour: TEAL, power: 9, soft: 4, low: [-16, 0.3, -4.5], high: [16, 11, 1] })
}
const EDGE_OUT = -0.9

/** To eat at, to sit in, to cook in: from the stair on the left to the kitchen on the right. */
function below(k: Kit, fine: boolean) {
  const g = GROUND
  for (let i = 0; i < 12; i++) put(k, 'boards', [-10.1, -8.8], [g + 0.26 + i * 0.27, g + 0.32 + i * 0.27], [-5.7 - i * 0.36, -5.34 - i * 0.36], '#9a7049')
  k.quad('bronze', [-8.78, 0.1, -5.4], [-8.78, 0.3, -5.4], [-8.78, 3.3, -9.5], [-8.78, 3.1, -9.5], '#2b2724')

  // a long table before a wall of walnut, with a picture
  put(k, 'walnut', [-8.7, -5.3], [g, 3.04], [BACK, BACK + 0.06], '#6f4d37')
  put(k, 'boards', [-8.2, -5.8], [g + 0.25, g + 0.8], [BACK + 0.08, BACK + 0.5], '#4b3526')
  vase(k, [-7.8, BACK + 0.3], g + 0.8, 0.5, '#d9d2c2')
  bowl(k, [-6.3, BACK + 0.3], g + 0.8, 0.2, '#7d8f8a')
  picture(k, [-7.7, -6.3], [1.15, 2.4], BACK + 0.07, '#d8c9a8', [[0.12, 0.88, 0.1, 0.42, '#b5653a'], [0.12, 0.88, 0.46, 0.9, '#e7d6b0']])
  put(k, 'rug', [-8.6, -5.5], [g, g + 0.055], [-9.3, -6.8], '#8f8578')
  table(k, [-8.35, -5.75], [-8.6, -7.55], g, 0.75, '#7c5a40')
  for (const u of [-8.1, -7.3, -6.5]) { chair(k, [u, -7.5], g, 1, '#c9b899'); chair(k, [u, -9.1], g, -1, '#c9b899') }
  bowl(k, [-7.05, -8.1], g + 0.75, 0.2, '#e8e0d0', '#c9822f')

  // the sofa and its great canvas, two armchairs with their backs to the pool, and what lies about
  put(k, 'rug', [-4.9, 2], [g, g + 0.055], [-9.6, -5.5], '#c3b294')
  sofa(k, [-4.2, -10.1], g, 5.6, 1, '#3d4044', '#4e5256', false, ['#b5653a', '#d9cdb4', '#2f6268', '#d9cdb4'])
  for (const u of [-3.4, -0.6]) sofa(k, [u, -6.6], g, 1, 0.9, '#a58a68', '#b89c78', true)
  table(k, [-2.5, 0], [-8.3, -7.35], g, 0.36, '#6d4c34')
  for (const [u, y, colour] of [[-2.3, 0, '#d9d2c2'], [-2.27, 0.05, '#2f6268'], [-2.24, 0.1, '#b5653a']] as const) put(k, 'cloth', [u, u + 0.42 - y], [g + 0.36 + y, g + 0.41 + y], [-8.05, -7.72], colour)
  bowl(k, [-1, -7.85], g + 0.36, 0.17, '#4a4743')
  vase(k, [-0.3, -7.7], g + 0.36, 0.34, '#c9bda6')
  put(k, 'boards', [1.75, 2.4], [g, g + 0.62], [-10.85, -10.2], '#4b3526')
  turned(k, 'slabs', [-1.9, -6], g, [[0.16, 0], [0.05, 0.03], [0.05, 0.44], [0.24, 0.46], [0.24, 0.5], [0, 0.5]], '#cabfaa')
  put(k, 'cloth', [-3.3, 0.5], [1.05, 2.65], [BACK + 0.02, BACK + 0.08], '#e6dcc8') // the canvas: two blocks of colour of our own
  put(k, 'cloth', [-3, -0.6], [1.3, 2.4], [BACK + 0.08, BACK + 0.09], '#1f5f66')
  put(k, 'cloth', [-0.6, 0.2], [1.3, 2.4], [BACK + 0.08, BACK + 0.09], '#c9722f')
  shelves(k, [2.6, 4.3], [g, 2.9], BACK, 5, fine)

  // the kitchen: cupboards of walnut under pale stone, a shelf with a light beneath, an oven in a tall press, and the island with its stools
  put(k, 'walnut', [4.5, 8.7], [g + 0.08, 0.88], [BACK, BACK + 0.62], '#7c593f')
  put(k, 'slabs', [4.5, 8.7], [0.88, 0.94], [BACK, BACK + 0.65], '#ded5c4')
  put(k, 'slabs', [4.5, 8.7], [0.94, 1.56], [BACK, BACK + 0.03], '#cfc4b2')
  put(k, 'boards', [4.5, 8.7], [1.56, 1.61], [BACK, BACK + 0.32], '#6a4934', '')
  put(k, 'lamp', [4.6, 8.6], [1.545, 1.56], [BACK + 0.1, BACK + 0.13], '#ffcf98', '')
  put(k, 'boards', [4.5, 8.7], [2.06, 2.11], [BACK, BACK + 0.32], '#6a4934', '')
  for (let i = 0; i < (fine ? 15 : 5); i++) {
    const u = 4.75 + i * (fine ? 0.27 : 0.85)
    if (i % 5 === 3) vase(k, [u, BACK + 0.16], 1.61, 0.3, '#7d8f8a')
    else turned(k, 'tiles', [u, BACK + 0.16], i % 2 ? 1.61 : 2.11, [[0.05, 0], [0.1, 0.05 + i % 3 * 0.05], [0, 0.06 + i % 3 * 0.05]], ['#ece4d4', '#c9bda6', '#a9785a'][i % 3], 7)
  }
  put(k, 'walnut', [8.7, 9.95], [g, 2.6], [BACK, BACK + 0.66], '#6f4d37')
  for (const y of [0.75, 1.45]) put(k, 'bronze', [9, 9.65], [y, y + 0.56], [BACK + 0.66, BACK + 0.68], '#1d1b1a')
  put(k, 'tiles', [5.2, 8.4], [g, 0.9], [-8.6, -7.5], '#3c3a38')
  put(k, 'slabs', [5.1, 8.5], [0.9, 0.96], [-8.7, -7.4], '#dcd2c0')
  put(k, 'bronze', [7.55, 7.59], [0.96, 1.3], [-8.3, -8.26], '#b08a58')
  put(k, 'bronze', [7.55, 7.59], [1.27, 1.3], [-8.3, -8.06], '#b08a58')
  bowl(k, [5.9, -8.05], 0.96, 0.19, '#d9d2c2', '#7f9a3c')
  for (const u of [5.5, 6.3, 7.1, 7.9]) {
    turned(k, 'cloth', [u + 0.1, -7], 0, [[0.17, 0.66], [0.19, 0.7], [0, 0.73]], '#a9785a', 8)
    put(k, 'cloth', [u - 0.08, u + 0.28], [0.72, 0.94], [-6.86, -6.82], '#a9785a')
    turned(k, 'bronze', [u + 0.1, -7], g, [[0.15, 0], [0.02, 0.03], [0.02, 0.66]], '#2b2724', 6)
  }
}

/** The library behind the fire: walnut, books with lights among them, pictures in gilt frames, and a bar. */
function middle(k: Kit, fine: boolean) {
  const f = FIRST
  shelves(k, [-11.9, -7.6], [f, f + 2.85], BACK, 5, fine)
  put(k, 'rug', [-11.4, -7.2], [f, f + 0.055], [-9.8, -5.6], '#7d4a3a')
  sofa(k, [-11, -7.7], f, 1, 0.95, '#6c4a35', '#87604a', true)
  sofa(k, [-8.7, -7.7], f, 1, 0.95, '#6c4a35', '#87604a', true)
  turned(k, 'boards', [-9.35, -7.3], f, [[0.18, 0], [0.04, 0.03], [0.04, 0.46], [0.3, 0.48], [0.3, 0.52], [0, 0.52]], '#4b3324')
  picture(k, [-5.4, -4], [f + 1.05, f + 2.45], BACK, '#d9c79c', [[0.1, 0.9, 0.08, 0.5, '#31525a'], [0.3, 0.72, 0.3, 0.8, '#c9722f']], '#b08a4c')
  picture(k, [-3.3, 0.2], [f + 0.95, f + 2.5], BACK, '#e3d6ba', [[0.05, 0.42, 0.08, 0.92, '#8f3f2c'], [0.45, 0.95, 0.08, 0.45, '#c8973f'], [0.45, 0.95, 0.5, 0.92, '#2f4d55']], '#b08a4c')
  picture(k, [0.9, 2.2], [f + 1.05, f + 2.45], BACK, '#c8b28a', [[0.15, 0.85, 0.15, 0.85, '#4d5a3a'], [0.35, 0.65, 0.3, 0.7, '#e3d6ba']], '#b08a4c')
  for (const u of [-4.7, -1.55, 1.55]) put(k, 'bronze', [u - 0.3, u + 0.3], [f + 2.62, f + 2.66], [BACK + 0.02, BACK + 0.2], '#b08a4c', '')
  put(k, 'rug', [-4.6, 1.8], [f, f + 0.055], [-10.1, -6.2], '#8f7a5c')
  sofa(k, [-3.4, -10.5], f, 3.8, 1, '#6a5747', '#7d6856', false, ['#b5653a', '#c8b490', '#31525a'])
  table(k, [-2.6, -0.4], [-8.6, -7.8], f, 0.38, '#4b3324')
  put(k, 'boards', [1, 1.6], [f, f + 0.55], [-10.7, -10.1], '#4b3324')
  // the bar: bottles before lit shelves, a counter of dark stone and three stools
  put(k, 'walnut', [4.9, 9.6], [f, f + 2.85], [BACK, BACK + 0.04], '#4b3526')
  for (let i = 0; i < 3; i++) {
    const y = f + 1.05 + i * 0.52
    put(k, 'boards', [5.2, 9.3], [y, y + 0.04], [BACK + 0.04, BACK + 0.3], '#6a4934', '')
    put(k, 'lamp', [5.25, 9.25], [y + 0.04, y + 0.055], [BACK + 0.05, BACK + 0.08], '#ffb56c', '')
    for (let j = 0; j < (fine ? 24 : 6); j++) {
      const u = 5.34 + j * (fine ? 0.165 : 0.66)
      if ((j * 7 + i * 3) % 9 > 6) continue
      turned(k, 'tiles', [u, BACK + 0.19], y + 0.04, [[0.045, 0], [0.045, 0.19], [0.016, 0.25], [0.016, 0.33], [0, 0.33]], ['#7a4a22', '#39543c', '#c8a468', '#5a2c26', '#d8d0bc'][(j * 3 + i) % 5], fine ? 6 : 4)
    }
  }
  put(k, 'tiles', [5.4, 9.2], [f, f + 1.04], [-9.5, -9], '#332d2a')
  put(k, 'slabs', [5.3, 9.3], [f + 1.04, f + 1.1], [-9.6, -8.75], '#b9ab94')
  for (const u of [6, 7.2, 8.4]) {
    turned(k, 'cloth', [u, -8.35], f, [[0.18, 0.7], [0.2, 0.76], [0, 0.79]], '#8f5a3c', 8)
    turned(k, 'bronze', [u, -8.35], f, [[0.16, 0], [0.02, 0.03], [0.02, 0.7]], '#b08a58', 6)
  }
}

/** Two bedrooms, and between them a study. From the pool one sees what is tall: so the beds have high heads, and one of them posts. */
function above(k: Kit, fine: boolean) {
  const s = SECOND
  const top = CEILING - 0.05
  for (const u of WALLS) put(k, 'plaster', [u - 0.08, u + 0.08], [s, CEILING], [BACK, -7.1], '#d9ccb6')
  put(k, 'walnut', [-11.9, -6.8], [s, CEILING], [BACK, BACK + 0.03], '#8a6549')
  put(k, 'cloth', [4.1, 12.1], [s, CEILING], [BACK, BACK + 0.012], '#b9ab93')
  put(k, 'rug', [-11.6, -7.2], [s, s + 0.055], [-10, -7], '#cfc3ac')
  bed(k, [-10.55, -8.15], BACK + 0.03, s, { board: '#7d8a80', throws: '#4f6a66' })
  put(k, 'rug', [5, 11], [s, s + 0.055], [-10.2, -6.6], '#d3c6ae')
  bed(k, [6.7, 9.2], BACK + 0.02, s, { board: '#c2ab8a', throws: '#a55a38', posts: true })
  put(k, 'cloth', [7, 8.9], [s + 0.12, s + 0.5], [-8.9, -8.4], '#8d6a4a')
  for (const u of [-11.2, -7.5, 6, 9.9]) put(k, 'walnut', [u - 0.28, u + 0.28], [s + 0.12, s + 0.5], [BACK + 0.06, BACK + 0.55], '#6a4934')
  picture(k, [4.5, 5.5], [s + 1.35, s + 2.75], BACK + 0.02, '#e7dcc4', [[0.14, 0.86, 0.1, 0.48, '#39565c'], [0.14, 0.86, 0.52, 0.9, '#d9a441']])
  picture(k, [10.5, 11.7], [s + 1.35, s + 2.75], BACK + 0.02, '#e7dcc4', [[0.14, 0.5, 0.1, 0.9, '#b5653a'], [0.54, 0.86, 0.1, 0.9, '#7d8a80']])
  sofa(k, [10.4, -7.9], s, 1, 0.95, '#cdbfa6', '#dacdb5')
  // the study: books up to the ceiling on either side of a picture, a desk, and three lamps that hang at different heights
  shelves(k, [-6.5, -4], [s, top - 0.1], BACK, 6, fine, '#8a6549')
  shelves(k, [1.3, 3.8], [s, top - 0.1], BACK, 6, fine, '#8a6549')
  put(k, 'walnut', [-4, 1.3], [s, CEILING], [BACK, BACK + 0.03], '#7a573e')
  picture(k, [-2.9, 0.2], [s + 1.3, s + 2.9], BACK + 0.03, '#efe6d4', [[0.06, 0.6, 0.1, 0.62, '#b9793f'], [0.06, 0.94, 0.66, 0.9, '#2f4d55'], [0.64, 0.94, 0.1, 0.62, '#e0c27a']])
  table(k, [-2.6, -0.1], [-8.3, -7.4], s, 0.76, '#6d4c34')
  sofa(k, [-3, -10.6], s, 3.3, 0.95, '#cdbfa6', '#dacdb5')
  // linen drawn back beside the glass of every room
  for (const [from, to] of [[-12.15, -10.9], [-7.5, -6.2], [3.5, 4.9], [11, 12.15]] as const) curtain(k, [from, to], -5.3, [s, top], fine)
}

export function rooms(work: Work) {
  const fine = work.detail.mouldings
  const baker = new Baker(work.random, work.detail.garden === 'whole' ? 0.75 : work.detail.shadows ? 1.5 : 4.5)
  light(baker)
  const { k } = baker
  k.group = 'own rooms'
  k.fine = fine
  const [ground, first, second] = STOREYS
  // the floors lie clear of the slabs under them, or the two would show through each other
  const shell = ({ u: [l, r], y: [low, high], front }: (typeof STOREYS)[number], wall: string, paint: string, floor: string, laid: string, ceiling: string) => {
    k.quad(wall, [l, low, BACK], [r, low, BACK], [r, high, BACK], [l, high, BACK], paint)
    k.quad(floor, [l, low + 0.03, front], [r, low + 0.03, front], [r, low + 0.03, BACK], [l, low + 0.03, BACK], laid)
    k.quad('plaster', [l, high - 0.012, BACK], [r, high - 0.012, BACK], [r, high - 0.012, front], [l, high - 0.012, front], ceiling)
  }
  shell(ground, 'plaster', '#c4b49a', 'slabs', '#c9bca6', '#d6cab6')
  shell(first, 'walnut', '#6a4934', 'boards', '#7a573e', '#5b4232')
  shell(second, 'plaster', '#d3c5ac', 'boards', '#a98259', '#dccfbb')
  below(k, fine)
  middle(k, fine)
  above(k, fine)
  for (const { at: [u, v], from, y, wide, storey } of SHADES) drum(k, u, v, from, y, wide, storey === 1 ? '#ffbf7c' : '#ffdcae')

  // things that grow in pots, lit by the lamps beside them
  const pots = [[-5, -10.8, GROUND, 1.05, 1], [2.9, -5.6, GROUND, 0.95, 0.9], [-10, -10.9, GROUND, 0.8, 0.6], [3.4, -10.8, FIRST, 1, 0.75], [10.6, -11, FIRST, 0.95, 0.7], [3.2, -6.4, SECOND, 1.2, 0.95], [-11.9, -6.9, SECOND, 1.05, 0.8]] as const
  work.to.crowd(work.to.shape(`paddles ${fine}`, () => paddles(fine)), pots.map(([u, v, y, size, strength], i) => ({ at: [u, y + 0.38, v] as const, turn: i * 2.1, size, colour: new Color(2.2, 1.65, 1.05).multiplyScalar(strength) })), { name: 'own house plants', frame: 'building', finish: 'blade', casts: true, receives: true })
  for (const [u, v, y] of pots) turned(k, 'tiles', [u, v], y, [[0.17, 0], [0.25, 0.42], [0.22, 0.44], [0, 0.38]], '#8f8778')
  baker.raise(work.to)
}
