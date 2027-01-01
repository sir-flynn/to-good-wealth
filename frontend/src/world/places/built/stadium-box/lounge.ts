import type { Point, Spot } from '../../kit/building/Faces'
import { shapeOf, values } from '../../kit/shape'
import { armchair, leftScarf } from './chair'
import { Clay } from './clay'
import { type Grip, type Guest, guest } from './guest'
import { BAND, behind, BOX, CREAM, CU, NOTCH, OURS, PLUM, ROWS, TREAD, UPPER } from './measures'
import { bar, facing, type Stage } from './stage'
import { supper } from './supper'

// The box itself, as the board has it: twelve deep armchairs in two rows, a stair between them, warm timber, a pale roof, and pies.

const [W, E] = [CU - BOX.half, CU + BOX.half]
const { floor: FLOOR, front: FRONT, glass: GLASS, back: BACK } = BOX
const CEILING = FLOOR + BOX.high
const [OAK, TIMBER, DARK, BRONZE, WARM, PALE] = ['#9a6a42', '#8a5a38', '#3d281b', '#8a6237', '#b9966a', '#cfc8bb']
/** From its middle, where the twelve sit: three on either side of the stair. */
const PLACES = [-3.95, -2.87, -1.79, 1.79, 2.87, 3.95].map((u) => u * 0.97)

const SKINS = ['#c98f6c', '#8a5a3e', '#d8a888', '#a8714f']
const ON_ARMS: [Grip, Grip] = [{ curl: 0.42, way: [0, -0.1, 1], palm: [0, -1, 0] }, { curl: 0.42, way: [0, -0.1, 1], palm: [0, -1, 0] }]
/** On the way up out of a chair, with a hand on either arm of it. */
const RISING = { hips: [0, 0.68, -0.02] as Point, lean: 0.5, feet: [[-0.14, 0.07, 0.26], [0.15, 0.07, 0.22]] as const, hands: [[-0.42, 0.69, 0.12], [0.42, 0.69, 0.12]] as const, elbows: [[-1, 0.2, -0.6], [1, 0.2, -0.6]] as const, grips: ON_ARMS }
interface Here extends Guest { u: number; v: number; y: number; turn?: number; size?: number; /** Their face is seen from close by. */ near?: boolean }
/** The eight who are here tonight. They look north, over the pitch. */
const GUESTS: Here[] = [
  // at the end of the front row, on his feet: grey hair, a cap and a dark coat, and one fist in the air
  { u: PLACES[0] + 0.06, v: ROWS[0].v - 0.42, y: ROWS[0].y, top: 'coat', colour: '#23272f', legs: '#33363d', skin: SKINS[2], hair: '#a5a29c', cut: 'short', hat: 'cap', hatColour: '#5d574b', scarf: 'both', shout: true, build: [1.06, 1.14, 1.04],
    hands: [[-0.36, 1.95, 0.14], [0.36, 1.13, 0.26]], elbows: [[-1, 0, 0.1], [1, -0.4, -0.3]], grips: [{ curl: 1, palm: [0.3, 0, -1] }, { curl: 0.9, palm: [-0.4, 0.9, 0] }], look: [-6, 4], lean: 0.06, seed: 3 },
  // and beside him somebody with both hands on their head
  { u: PLACES[1] - 0.36, v: ROWS[0].v - 0.46, y: ROWS[0].y, size: 1.03, top: 'jumper', colour: '#6d5385', legs: '#2f3d5c', denim: true, skin: SKINS[0], hair: '#3f2a1d', cut: 'short', shout: true,
    hands: [[-0.135, 1.745, -0.03], [0.135, 1.745, -0.03]], elbows: [[-1, 0.1, 0.15], [1, 0.1, 0.15]], grips: [{ curl: 0.3, way: [1, 0.35, 0.1], palm: [0.3, -1, 0] }, { curl: 0.3, way: [-1, 0.35, -0.1], palm: [-0.3, -1, 0] }], look: [4, 3], lean: 0.02, seed: 11 },
  { ...RISING, u: PLACES[3], v: ROWS[0].v - 0.16, y: ROWS[0].y, size: 0.96, top: 'jumper', colour: '#c9bea6', legs: '#33415f', denim: true, skin: SKINS[1], hair: '#1d1512', cut: 'long', build: [0.9, 0.9, 1], look: [-8, 26], seed: 21 },
  { ...RISING, u: PLACES[4], v: ROWS[0].v - 0.16, y: ROWS[0].y, size: 1.02, top: 'puffer', colour: '#2c405e', legs: '#26282e', skin: SKINS[3], hair: '#2b1c14', cut: 'short', hat: 'bobble', hatColour: '#4a2360', hands: [[-0.42, 0.69, 0.12], [0.2, 1.2, 0.5]], grips: [ON_ARMS[0], { curl: 1, palm: [-1, 0, 0] }], look: [-3, 26], seed: 31 },
  { ...RISING, u: PLACES[2], v: ROWS[0].v - 0.16, y: ROWS[0].y, size: 1, top: 'denim', colour: '#3f4d66', legs: '#3a3532', skin: SKINS[2], hair: '#7e4a28', cut: 'tail', scarf: 'front', build: [0.92, 0.9, 1], look: [-6, 26], seed: 41 },
  { ...RISING, u: PLACES[4], v: ROWS[1].v - 0.16, y: ROWS[1].y, size: 1.03, top: 'hoodie', colour: '#4c5d4c', legs: '#2c2e36', skin: SKINS[0], hair: '#33231a', cut: 'curls', build: [1.04, 1.04, 1], look: [7, 26], seed: 51 },
  // two are still at the pies
  { u: -1.5, v: GLASS + 4.35, y: FLOOR, turn: 0.5, top: 'shirt', colour: '#9c5a4c', legs: '#2a2c33', skin: SKINS[3], hair: '#191412', cut: 'curls', hands: [[-0.16, 1.1, 0.36], [0.24, 1.08, 0.32]], grips: [{ curl: 0.55, palm: [1, 0, 0.2] }, { curl: 0.7, palm: [-1, 0, 0] }], look: [0, -14], near: true, seed: 61 },
  { u: 0.9, v: GLASS + 4.4, y: FLOOR, turn: -0.3, size: 0.95, top: 'jumper', colour: '#a9853f', legs: '#4a4238', skin: SKINS[2], hair: '#5a3a24', cut: 'bun', build: [0.9, 0.9, 1], hands: [[-0.16, 1.24, 0.3], [0.27, 0.9, 0.1]], grips: [{ curl: 0.75, palm: [1, 0.2, 0] }, { curl: 0.35 }], look: [20, 0], near: true, seed: 71 },
]

/** Everything in our gap between two aisles, from the edge of the balcony to the back wall. */
export function lounge(stage: Stage) {
  const { detail, whole } = stage
  const fine = detail.mouldings
  const { k, done } = stage.kit('the box', { casts: true })
  const quad = (finish: string, a: Point, b: Point, c: Point, d: Point, colour: string, metres?: Spot[]) => k.quad(finish, a, b, c, d, colour, metres)

  // the balcony: three steps of oak, each with its edge, and the front with its bronze
  const [one, two] = [ROWS[0].y, ROWS[1].y]
  const [back1, back2] = [FRONT + 1.5, FRONT + 2.85]
  k.box('painted', [W, FLOOR - 2, FRONT], [E, one, FRONT + 0.14], '#9d968a', '')
  quad('painted', [W, FLOOR - 2, FRONT + 0.14], [W, FLOOR - 2, FRONT], [W, FLOOR, FRONT], [W, FLOOR, FRONT + 0.14], PALE)
  quad('lit', [E, one - 0.16, FRONT - 0.012], [W, one - 0.16, FRONT - 0.012], [W, one - 0.1, FRONT - 0.012], [E, one - 0.1, FRONT - 0.012], '#ffcf94')
  const deck = (y: number, v0: number, v1: number) => quad('boards', [W, y, v1], [E, y, v1], [E, y, v0], [W, y, v0], OAK, [[0, v1], [E - W, v1], [E - W, v0], [0, v0]])
  deck(one, FRONT, back1)
  deck(two, back1, back2)
  deck(FLOOR, back2, BACK)
  for (const [y0, y1, v] of [[one, two, back1], [two, FLOOR, back2]]) {
    quad('painted', [E, y0, v], [W, y0, v], [W, y1, v], [E, y1, v], DARK)
    quad('lit', [E, y1 - 0.06, v - 0.012], [W, y1 - 0.06, v - 0.012], [W, y1 - 0.02, v - 0.012], [E, y1 - 0.02, v - 0.012], '#c98a46')
    k.box('painted', [CU - 0.95, y0, v - 0.42], [CU + 0.95, (y0 + y1) / 2, v], TIMBER)
  }
  // bronze rail on glass, on three sides
  const rail = (a: Point, b: Point) => {
    quad('clear', a, b, [b[0], b[1] + 0.86, b[2]], [a[0], a[1] + 0.86, a[2]], '#c8d6da')
    quad('clear', [b[0], b[1] + 0.84, b[2]], [a[0], a[1] + 0.84, a[2]], [a[0], a[1] + 0.87, a[2]], [b[0], b[1] + 0.87, b[2]], '#ffffff')
    bar(k, 'gilt', [a[0], a[1] + 0.9, a[2]], [b[0], b[1] + 0.9, b[2]], 0.035, BRONZE, 6)
    const n = Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 1.7)
    for (let i = 0; i <= n; i++) {
      const [u, v] = [a[0] + (b[0] - a[0]) * i / n, a[2] + (b[2] - a[2]) * i / n]
      bar(k, 'gilt', [u, a[1] - 0.1, v], [u, a[1] + 0.9, v], 0.022, BRONZE, 4)
    }
  }
  rail([W + 0.03, one, FRONT + 0.07], [E - 0.03, one, FRONT + 0.07])
  for (const u of [W + 0.03, E - 0.03]) { rail([u, one, FRONT + 0.07], [u, one, back1]); rail([u, two, back1], [u, two, back2]) }

  // timber walls on either side, from the last row to the back, and over them the roof slab with its strip of light
  for (const [u, way] of [[W, 1], [E, -1]] as const) {
    const inner = u + way * 0.02
    const [a, b] = way > 0 ? [BACK, GLASS - 0.2] : [GLASS - 0.2, BACK]
    quad('boards', [inner, FLOOR, a], [inner, FLOOR, b], [inner, CEILING, b], [inner, CEILING, a], TIMBER)
    const o = u - way * 0.3
    quad('boards', [o, FLOOR - 2, b], [o, FLOOR - 2, a], [o, CEILING, a], [o, CEILING, b], TIMBER)
    k.box('boards', [Math.min(u, o), FLOOR, GLASS - 0.3], [Math.max(u, o) + (way > 0 ? 0.02 : 0), CEILING, GLASS - 0.18], DARK, '')
  }
  const eaves = GLASS - 0.1
  k.box('painted', [W - 0.5, CEILING, eaves], [E + 0.5, CEILING + 0.42, BACK], PALE, '')
  quad('lit', [E + 0.4, CEILING + 0.05, eaves - 0.01], [W - 0.4, CEILING + 0.05, eaves - 0.01], [W - 0.4, CEILING + 0.11, eaves - 0.01], [E + 0.4, CEILING + 0.11, eaves - 0.01], '#ffcf94')
  // the sliding panes stand open, folded to either side
  for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
    const u = (side < 0 ? W : E) - side * (0.12 + i * 0.07)
    for (const [v0, v1, y0, y1] of [[GLASS, GLASS + 1.9, FLOOR, FLOOR + 0.07], [GLASS, GLASS + 1.9, CEILING - 0.07, CEILING], [GLASS, GLASS + 0.06, FLOOR, CEILING], [GLASS + 1.84, GLASS + 1.9, FLOOR, CEILING]]) k.box('gilt', [u - 0.02, y0, v0], [u + 0.02, y1, v1], BRONZE, '')
  }

  // the room: a warm wall with a sideboard and three pictures, and a mirror of bronze
  quad('painted', [E, FLOOR, BACK], [W, FLOOR, BACK], [W, CEILING, BACK], [E, CEILING, BACK], WARM)
  quad('painted', [W, CEILING - 0.01, GLASS], [E, CEILING - 0.01, GLASS], [E, CEILING - 0.01, BACK], [W, CEILING - 0.01, BACK], '#e5d3b5')
  const [c0, c1, top] = [W + 0.3, CU + 1.2, FLOOR + 0.86]
  k.box('boards', [c0, FLOOR, BACK - 0.62], [c1, top, BACK], DARK)
  k.box('painted', [c0 - 0.05, top, BACK - 0.66], [c1 + 0.05, top + 0.05, BACK], '#8f887a')
  for (let i = 0; i <= 5; i++) { const u = c0 + 0.55 + i * 1.06; if (u < c1) bar(k, 'gilt', [u - 0.1, FLOOR + 0.7, BACK - 0.64], [u + 0.1, FLOOR + 0.7, BACK - 0.64], 0.01, BRONZE, 4) }
  // panels on the wall, and a rail over them
  const ledger = (u0: number, u1: number, y0: number, y1: number, out: number, colour: string) => k.box('painted', [u0, y0, BACK - out], [u1, y1, BACK], colour, '')
  ledger(W, E, CEILING - 0.14, CEILING, 0.07, '#cdb58e')
  ledger(W, E, FLOOR + 1.16, FLOOR + 1.21, 0.045, TIMBER)
  for (let i = 0; i <= 11; i++) { const u = W + i * (E - W) / 11; ledger(Math.max(W, u - 0.03), Math.min(E, u + 0.03), FLOOR, FLOOR + 1.16, 0.03, TIMBER) }
  quad('boards', [E, FLOOR, BACK - 0.012], [W, FLOOR, BACK - 0.012], [W, FLOOR + 1.16, BACK - 0.012], [E, FLOOR + 1.16, BACK - 0.012], '#6e4429')
  // three photographs in which nobody is to be known: the arch at sunset, hands and scarves before the lights, and an old ground with two towers
  for (let i = 0; i < 3; i++) {
    const [u, y] = [W + 1.5 + i * 2.1, FLOOR + 1.84]
    k.box('gilt', [u - 0.74, y - 0.5, BACK - 0.05], [u + 0.74, y + 0.5, BACK], '#4a3524', '')
    const on = (x0: number, y0: number, x1: number, y1: number, colour: string, out: number, x2 = x1, x3 = x0) => quad('painted', [u - x0, y + y0, BACK - out], [u - x1, y + y0, BACK - out], [u - x2, y + y1, BACK - out], [u - x3, y + y1, BACK - out], colour)
    on(-0.69, -0.45, 0.69, 0.45, '#b8ae9a', 0.052)
    const sky = [['#b8623a', '#c98a4e', '#6a4a72'], ['#20263c', '#2c3450', '#39415c'], ['#8f7a58', '#a08a66', '#b09a74']][i]
    sky.forEach((colour, n) => on(-0.58, -0.34 + n * 0.226, 0.58, -0.34 + (n + 1) * 0.226, colour, 0.054))
    if (i === 0) {
      on(-0.58, -0.34, 0.58, -0.12, '#2b1a2c', 0.056, 0.5, -0.5)
      const pieces = fine ? 14 : 8
      for (let n = 0; n < pieces; n++) { const at = (t: number): Spot => [(t - 0.5) * 0.96, -0.14 + Math.sin(t * Math.PI) * 0.36]; const [p, q] = [at(n / pieces), at((n + 1) / pieces)]; bar(k, 'painted', [u - p[0], y + p[1], BACK - 0.058], [u - q[0], y + q[1], BACK - 0.058], 0.012, '#e9d9c4', 3) }
      on(-0.58, -0.34, 0.58, -0.25, '#4f6a34', 0.058, 0.5, -0.5)
    } else if (i === 1) {
      for (const x of [-0.42, 0.42]) for (let n = 0; n < 3; n++) on(x - 0.06 + n * 0.045, 0.2, x - 0.03 + n * 0.045, 0.235, '#f0ecd8', 0.058)
      for (let n = 0; n < 12; n++) { // heads, arms and scarves against the light
        const x = -0.53 + n * 0.096
        const high = -0.1 + 0.07 * Math.sin(n * 2.3)
        on(x - 0.045, -0.34, x + 0.045, high - 0.06, '#0d0f18', 0.056, x + 0.03, x - 0.03)
        k.lathe('painted', u - x, BACK - 0.056, [[0.026, y + high - 0.06], [0.03, y + high - 0.03], [0.018, y + high - 0.002]], '#0d0f18', fine ? 6 : 4)
        if (n % 3 === 1) { on(x - 0.06, high + 0.1, x + 0.1, high + 0.15, n % 2 ? '#8a7aa0' : '#c9bc9c', 0.06); for (const s of [-0.055, 0.09]) on(x + s - 0.01, high - 0.08, x + s + 0.01, high + 0.11, '#0d0f18', 0.058) }
      }
    } else {
      on(-0.58, -0.34, 0.58, -0.2, '#6b5a3e', 0.056)
      on(-0.5, -0.2, 0.5, -0.02, '#d2bf98', 0.056)
      for (let n = 0; n < 9; n++) on(-0.46 + n * 0.105, -0.19, -0.4 + n * 0.105, -0.07, '#6b5a3e', 0.058)
      for (const x of [-0.2, 0.2]) { on(x - 0.06, -0.2, x + 0.06, 0.16, '#dccaa4', 0.06); on(x - 0.05, 0.16, x + 0.05, 0.22, '#c9b68e', 0.06, x + 0.012, x - 0.012); bar(k, 'painted', [u - x, y + 0.2, BACK - 0.06], [u - x, y + 0.31, BACK - 0.06], 0.005, '#4f4230', 3) }
    }
  }
  // an oven with its light on, and a tray of more of the same under two warming lamps
  const oven = CU - 0.55
  k.box('painted', [oven - 0.34, FLOOR + 0.12, BACK - 0.645], [oven + 0.34, FLOOR + 0.78, BACK - 0.6], '#1b1a1c', 'f')
  quad('painted', [oven + 0.34, FLOOR + 0.12, BACK - 0.646], [oven - 0.34, FLOOR + 0.12, BACK - 0.646], [oven - 0.34, FLOOR + 0.78, BACK - 0.646], [oven + 0.34, FLOOR + 0.78, BACK - 0.646], '#232225')
  quad('lit', [oven + 0.25, FLOOR + 0.2, BACK - 0.65], [oven - 0.25, FLOOR + 0.2, BACK - 0.65], [oven - 0.25, FLOOR + 0.58, BACK - 0.65], [oven + 0.25, FLOOR + 0.58, BACK - 0.65], '#a8501a')
  for (const h of [0.3, 0.44]) { bar(k, 'painted', [oven - 0.25, FLOOR + h, BACK - 0.655], [oven + 0.25, FLOOR + h, BACK - 0.655], 0.006, '#2a1408', 3); for (const x of [-0.13, 0.1]) k.box('painted', [oven + x - 0.07, FLOOR + h + 0.006, BACK - 0.656], [oven + x + 0.07, FLOOR + h + 0.05, BACK - 0.652], '#4a1f08', '') }
  bar(k, 'gilt', [oven - 0.26, FLOOR + 0.67, BACK - 0.69], [oven + 0.26, FLOOR + 0.67, BACK - 0.69], 0.012, '#b5b0a6', 5)
  const tray = CU - 2.6
  k.box('gilt', [tray - 0.5, top + 0.05, BACK - 0.5], [tray + 0.5, top + 0.09, BACK - 0.14], '#8d8a84')
  for (let i = 0; i < 8; i++) k.lathe('painted', tray - 0.37 + (i % 4) * 0.245, BACK - 0.41 + Math.floor(i / 4) * 0.18, [[0.06, top + 0.09], [0.078, top + 0.135], [0.07, top + 0.15], [0.01, top + 0.165]], i % 3 ? '#a5692e' : '#935720', fine ? 10 : 6)
  for (const x of [-0.24, 0.24]) {
    bar(k, 'gilt', [tray + x, top + 0.56, BACK - 0.32], [tray + x, top + 0.72, BACK - 0.32], 0.01, BRONZE, 4)
    k.lathe('gilt', tray + x, BACK - 0.32, [[0.11, top + 0.44], [0.085, top + 0.52], [0.03, top + 0.57]], '#a8713c', fine ? 14 : 7)
    k.lathe('lit', tray + x, BACK - 0.32, [[0.01, top + 0.425], [0.06, top + 0.43], [0.085, top + 0.45]], '#ffb25a', fine ? 12 : 6)
  }
  bar(k, 'gilt', [tray - 0.48, top + 0.72, BACK - 0.32], [tray + 0.48, top + 0.72, BACK - 0.32], 0.012, BRONZE, 4)
  for (const x of [-0.48, 0.48]) bar(k, 'gilt', [tray + x, top + 0.09, BACK - 0.32], [tray + x, top + 0.72, BACK - 0.32], 0.012, BRONZE, 4)
  k.box('boards', [E - 2.1, FLOOR, BACK - 0.05], [E - 1.0, FLOOR + 2.15, BACK], DARK, '') // the door
  bar(k, 'gilt', [E - 1.95, FLOOR + 0.95, BACK - 0.1], [E - 1.95, FLOOR + 1.2, BACK - 0.1], 0.02, BRONZE, 5)

  // the table under its cloth, across the room behind the glass
  const table = { u: CU, v: GLASS + 3.4, y: FLOOR + 0.9, long: 4.2, deep: 0.95 }
  const [a0, a1, b0, b1] = [table.u - table.long / 2, table.u + table.long / 2, table.v - table.deep / 2, table.v + table.deep / 2]
  for (const u of [a0 + 0.3, a1 - 0.3]) for (const v of [b0 + 0.2, b1 - 0.2]) k.box('boards', [u - 0.04, FLOOR, v - 0.04], [u + 0.04, table.y - 0.04, v + 0.04], DARK)
  // three lamps over it
  for (const d of [-1.35, 0, 1.35]) {
    bar(k, 'gilt', [CU + d, CEILING - 0.62, table.v], [CU + d, CEILING, table.v], 0.012, BRONZE, 4)
    k.lathe('gilt', CU + d, table.v, [[0.24, CEILING - 0.9], [0.2, CEILING - 0.76], [0.05, CEILING - 0.62]], BRONZE, fine ? 16 : 8)
    k.lathe('lit', CU + d, table.v, [[0.02, CEILING - 0.97], [0.12, CEILING - 0.93], [0.17, CEILING - 0.84], [0.1, CEILING - 0.78]], '#ffdca8', fine ? 12 : 6)
  }

  // over the box a club room behind glass, up to the seats of the upper tier, and the cheeks of the gap it all stands in
  const foot = UPPER.y + NOTCH * UPPER.rise
  const deep = UPPER.deep + NOTCH * TREAD
  const [p, q] = [behind(OURS, deep, foot), behind(OURS + 1, deep, foot)]
  const wall = p[2]
  const ledge = CEILING + 0.42
  const across = (finish: string, y0: number, y1: number, v: number, colour: string) => quad(finish, [q[0], y0, v], [p[0], y0, v], [p[0], y1, v], [q[0], y1, v], colour, [[q[0], 0], [p[0], 0], [p[0], y1 - y0], [q[0], y1 - y0]])
  const flat_ = (y: number, v0: number, v1: number, colour: string) => quad('painted', [p[0], y, v1], [q[0], y, v1], [q[0], y, v0], [p[0], y, v0], colour)
  across('painted', ledge, ledge + 0.9, wall, '#4a4d55')
  across('lounge', ledge + 0.9, foot - 1.5, wall, '#d8d2cc')
  across('painted', foot - 1.5, foot + 0.75, wall - 0.5, '#3d4047')
  across('lit', foot - 0.75, foot - 0.58, wall - 0.53, '#b9c6dd')
  flat_(foot + 0.75, wall - 0.5, wall + 0.1, '#8b8f96')
  quad('painted', [p[0], foot - 1.5, wall - 0.5], [q[0], foot - 1.5, wall - 0.5], [q[0], foot - 1.5, wall], [p[0], foot - 1.5, wall], '#2c2e34')
  k.box('painted', [p[0], CEILING + 0.05, eaves + 0.15], [q[0], ledge, wall], '#55575e', '')
  for (const [u, way] of [[p[0], 1], [q[0], -1]] as const) {
    const at = (d: number, y: number): Point => [u, y, behind(OURS, d, 0)[2]]
    // they follow the rake of the seats beside them
    facing(k, 'painted', [at(deep, BAND.floor - 3), at(BAND.deep - 0.3, BAND.floor - 3), at(BAND.deep - 0.3, UPPER.y + 0.75), at(deep, foot + 0.9)], [u + way, BAND.floor, at(deep, 0)[2]], '#62646c')
    // glass to the boxes on either side, a plain banner above it in the colours of each side, and a line of light along the rake
    const on = (d0: number, y0: number, d1: number, y1: number, finish: string, colour: string, out: number) => {
      const pts = ([[d0, y0], [d1, y0], [d1, y1], [d0, y1]] as const).map(([d, y]): Point => [u + way * out, y, at(d, 0)[2]]) as [Point, Point, Point, Point]
      facing(k, finish, pts, [u + way * 2, y0, pts[0][2]], colour, [[pts[0][2], 0], [pts[1][2], 0], [pts[1][2], y1 - y0], [pts[0][2], y1 - y0]])
    }
    on(BAND.deep + 0.5, FLOOR + 0.75, deep - 0.5, FLOOR + 3.3, 'lounge', '#a89c94', 0.03)
    on(BAND.deep + 0.3, FLOOR + 3.3, deep - 0.3, FLOOR + 3.55, 'painted', '#8b8f96', 0.06)
    on(BAND.deep + 1.2, FLOOR + 3.85, BAND.deep + 3.1, UPPER.y + 1.4, 'canvas', PLUM, 0.05)
    on(BAND.deep + 3.5, FLOOR + 3.85, BAND.deep + 5.4, UPPER.y + 2.9, 'canvas', CREAM, 0.05)
    bar(k, 'lit', [u + way * 0.03, UPPER.y + 0.45, at(BAND.deep - 0.2, 0)[2]], [u + way * 0.03, foot + 0.6, at(deep, 0)[2]], 0.05, '#c9d2e4', 4)
    bar(k, 'skin', at(BAND.deep - 0.3, UPPER.y + 1.6), at(deep, foot + 1.9), 0.04, '#dcd9d2', 4)
    for (let i = 0; i <= 6; i++) { const t = i / 6; const [d, y] = [BAND.deep - 0.3 + (deep - BAND.deep + 0.3) * t, UPPER.y + 0.7 + (foot + 0.2 - UPPER.y) * t]; bar(k, 'skin', at(d, y), at(d, y + 0.9), 0.025, '#dcd9d2', 4) }
  }
  for (const [u0, u1] of [[p[0], W - 0.3], [E + 0.3, q[0]]]) quad('painted', [u1, FLOOR - 2, wall - 0.02], [u0, FLOOR - 2, wall - 0.02], [u0, ledge, wall - 0.02], [u1, ledge, wall - 0.02], '#3a3c44')
  // the floors beside the box, between it and the cheeks
  for (const [u0, u1] of [[p[0], W - 0.3], [E + 0.3, q[0]]]) {
    quad('concrete', [u0, FLOOR, BACK], [u1, FLOOR, BACK], [u1, FLOOR, FRONT - 0.3], [u0, FLOOR, FRONT - 0.3], '#77736f')
    quad('painted', [u1, FLOOR - 2, FRONT - 0.3], [u0, FLOOR - 2, FRONT - 0.3], [u0, FLOOR + 1, FRONT - 0.3], [u1, FLOOR + 1, FRONT - 0.3], '#33363d')
  }
  done()

  const by = detail.corners ? 1.35 : fine ? 1.95 : detail.shadows ? 3.6 : 5.7
  const chairs = new Clay()
  armchair(chairs, detail.corners ? 3 : fine ? 2 : 0)
  const on = { frame: 'building', finish: 'cloth', casts: true, receives: true } as const
  stage.to.crowd(stage.to.shape('armchair', () => chairs.shape()), ROWS.flatMap(({ y, v }) => PLACES.map((u) => ({ at: [CU + u, y + stage.floor, v] as const }))), { ...on, name: 'armchairs' })
  const clay = new Clay()
  const hot = supper(clay, table, detail.corners ? 2 : fine ? 1 : 0)
  for (const [place, row, aside] of [[1, 1, 0.1], [3, 1, -0.1]]) {
    clay.place = { at: [CU + PLACES[place], ROWS[row].y, ROWS[row].v], turn: 0, size: 1 }
    leftScarf(clay, by, aside)
  }
  for (const { u, v, y, turn = 0, size = 1, near, ...who } of GUESTS) {
    clay.place = { at: [CU + u, y, v], turn: Math.PI + turn, size }
    guest(clay, who, { by, legs: detail.shadows ? 1 : 1.8, ...(!detail.shadows && { most: near ? 0.07 : 0.083 }), face: near ? Math.min(1, (detail.shadows ? 1.5 : 2.2) / by) : detail.shadows ? 1 : 1.15 })
  }
  stage.add(clay.shape(), { name: 'box people', finish: 'cloth', casts: true, receives: true })
  if (whole) steam(stage, hot)
}

/** What rises from six hot pies and four cups of tea. */
function steam(stage: Stage, hot: readonly Point[]) {
  const [points, across]: number[][] = [[], []]
  hot.forEach(([u, y, v], i) => {
    for (const turn of [0.4, 1.9]) for (const [s, t] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) {
      const [wide, high] = i < 6 ? [0.05 + t * 0.07, 0.5] : [0.025 + t * 0.03, 0.26]
      points.push(u + Math.cos(turn) * s * wide, y + t * high, v + Math.sin(turn) * s * wide)
      across.push(s, t)
    }
  })
  stage.add(shapeOf({ position: values(points, 3), across: values(across, 2) }), { name: 'steam', finish: 'steam' })
}
