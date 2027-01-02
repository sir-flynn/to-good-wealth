import { Color, Vector3 } from 'three'
import type { Work } from '../kind'
import { Clay, stand, type Three } from './Clay'
import { OVENS } from './bakery'
import { BAKERY, EDGES, FLOOR, HALLS, LEVELS, SEAT } from './measures'
import { crowd, numbers, type Somebody } from './people'
import { strut } from './shapes'

const Y = LEVELS.d
/** The table under the tree, the board of the lesson, the stall, the beds of coffee, and the globe. */
const [TABLE, BOARD, STALL, GLOBE] = [{ u: 5.2, v: 31.6, turn: 0.1 }, { u: 9.6, v: 27.6, turn: 1.35 }, { u: 26.2, v: 29.2, turn: 0.62 }, { u: 0.6, v: 34.6 }]
const BEDS = [{ u: 15.6, v: 32.3, colour: '#8f2f26', turned: '#b5472d' }, { u: 16.2, v: 34.7, colour: '#c8993f', turned: '#dbb766' }]
const [WOOD, DARK, PAPER] = ['#a87b4d', '#5f4632', '#e2ddcf']
const CLOTHS = ['#4f7397', '#c98a2c', '#b04e34', '#3f6f5c']

/** The long table: a bench on either side, and what has been laid on it. */
function table(clay: Clay) {
  clay.box('boards', [-3, 0.71, -0.46], [3, 0.77, 0.46], WOOD)
  for (const x of [-2.5, 0, 2.5]) {
    clay.box('painted', [x - 0.05, 0, -0.38], [x + 0.05, 0.71, -0.28], DARK, 'tb')
    clay.box('painted', [x - 0.05, 0, 0.28], [x + 0.05, 0.71, 0.38], DARK, 'tb')
  }
  for (const z of [-0.95, 0.95]) {
    clay.box('boards', [-2.9, 0.39, z - 0.17], [2.9, 0.44, z + 0.17], WOOD)
    for (const x of [-2.4, 2.4]) clay.box('painted', [x - 0.04, 0, z - 0.14], [x + 0.04, 0.39, z + 0.14], DARK, 'tb')
  }
  for (const [x, side] of [[-2.1, -1], [0.75, -1], [-0.6, 1]] as const) clay.within(stand([x, 0.775, side * 0.2], side > 0 ? 0 : Math.PI), () => { // laptops, open towards whoever sits there
    clay.box('steel', [-0.17, 0, -0.12], [0.17, 0.016, 0.12], '#9a9da2')
    clay.within(stand([0, 0.014, -0.12], 0, 1, -0.28), () => {
      clay.box('steel', [-0.17, 0, -0.012], [0.17, 0.23, 0], '#8d9096')
      clay.face('glowing', [[-0.155, 0.015, 0.003], [0.155, 0.015, 0.003], [0.155, 0.215, 0.003], [-0.155, 0.215, 0.003]], '#5f7f96')
    })
  })
  for (const [x, z, turn] of [[-1.3, 0.22, 0.2], [-0.75, -0.2, 2.9], [1.6, 0.25, -0.3], [2.1, -0.2, 3.3], [0.35, 0.18, 0.1]]) clay.within(stand([x, 0.772, z], turn), () => clay.box('canvas', [-0.15, 0, -0.1], [0.15, 0.012, 0.1], PAPER))
  // a small house of card, a lamp somebody has made, cups, and a basket of fruit
  clay.box('painted', [2.35, 0.77, -0.02], [2.6, 0.9, 0.18], '#c9774f')
  clay.face('ribbed', [[2.32, 0.9, 0.2], [2.63, 0.9, 0.2], [2.63, 1, 0.08], [2.32, 1, 0.08]], '#6e7787')
  clay.face('ribbed', [[2.63, 0.9, -0.04], [2.32, 0.9, -0.04], [2.32, 1, 0.08], [2.63, 1, 0.08]], '#6e7787')
  for (const [x, z] of [[-1.75, 0.05], [0.1, -0.05], [1.25, 0.02], [1.95, 0.12]]) clay.turned('painted', [x, z], [[0.03, 0.77], [0.042, 0.86], [0.034, 0.86], [0.02, 0.8]], '#e6dfd0', 8)
  clay.turned('basket', [-0.25, 0.02], [[0.1, 0.77], [0.2, 0.9], [0.185, 0.9], [0.05, 0.83]], '#e0cda2', 14)
  for (const [x, z, tone] of [[-0.3, 0.05, '#d9a92f'], [-0.2, -0.03, '#c96a2c'], [-0.24, 0.1, '#8fa03a'], [-0.33, -0.05, '#c96a2c']] as const) clay.ball('skin', [x, 0.91, z], [0.055, 0.05, 0.055], tone, 7)
}

/** An agaseke: a round woven basket under a tall pointed lid. It stands on nought and is one metre high. */
function agaseke(): Clay {
  const clay = new Clay()
  clay.turned('basket', [0, 0], [[0.2, 0], [0.33, 0.1], [0.37, 0.27], [0.34, 0.42]], '#e2d0a6', 14, true)
  clay.turned('basket', [0, 0], [[0.37, 0.42], [0.375, 0.48], [0.3, 0.6], [0.16, 0.78], [0.04, 0.96], [0, 1]], '#e8d9b4', 14, true)
  return clay
}

/** The stall: posts, a shade of papyrus on its battens, shelves that step up, and cloths that hang at the back. */
function stall(clay: Clay) {
  const [w, d] = [2.5, 1.5]
  const shade = (z: number) => 2.72 - z * 0.12
  for (const x of [-w + 0.15, 0, w - 0.15]) for (const z of [-d + 0.2, d - 0.2]) clay.bar('boards', [x, 0, z], [x, shade(z), z], 0.055, DARK, 6)
  const mat = (y: number, flip: boolean) => {
    const corners: Three[] = [[-w, shade(d) + y, d], [w, shade(d) + y, d], [w, shade(-d) + y, -d], [-w, shade(-d) + y, -d]]
    clay.face('woven', flip ? corners.reverse() : corners, '#c8a86a')
  }
  mat(0.1, false)
  mat(0.06, true)
  for (const z of [-d, -0.5, 0.5, d]) clay.bar('boards', [-w, shade(z) + 0.03, z], [w, shade(z) + 0.03, z], 0.035, DARK, 5)
  for (const x of [-w, w]) clay.bar('boards', [x, shade(-d) + 0.07, -d], [x, shade(d) + 0.07, d], 0.035, DARK, 5)
  for (const [y, z] of [[0.5, 1], [0.85, 0.45], [1.2, -0.1]]) clay.box('boards', [-2.1, y - 0.04, z - 0.26], [2.1, y, z + 0.26], WOOD)
  for (const x of [-2, 0, 2]) clay.box('painted', [x - 0.03, 0, -0.3], [x + 0.03, 0.46, 1.2], DARK, 'b')
  CLOTHS.forEach((colour, i) => {
    const [x0, x1] = [-2.1 + i * 1.07, -1.1 + i * 1.07]
    clay.skin('canvas', 8, 1, (p, q, out) => out.set(x0 + (x1 - x0) * p, 1.5 + 1.15 * q, -d + 0.24 + 0.035 * Math.sin(p * 19 + i)), (at) => new Color(Math.floor((at.y - 1.5) / 0.19) % 2 ? colour : '#dccfae'))
  })
}

/** Coffee that dries in the sun on a raised bed. */
function bed({ k, whole }: Work, { u, v, colour, turned }: (typeof BEDS)[number]) {
  const [half, deep, top] = [4, 0.72, Y + 0.86]
  k.box('boards', [u - half, top - 0.13, v - deep], [u + half, top, v - deep + 0.06], DARK, '')
  k.box('boards', [u - half, top - 0.13, v + deep - 0.06], [u + half, top, v + deep], DARK, '')
  for (const side of [-1, 1]) k.box('boards', [u + side * half - 0.03, top - 0.13, v - deep], [u + side * half + 0.03, top, v + deep], DARK, '')
  k.quad('beans', [u - half, top - 0.04, v + deep - 0.05], [u + half * 0.3, top - 0.04, v + deep - 0.05], [u + half * 0.3, top - 0.04, v - deep + 0.05], [u - half, top - 0.04, v - deep + 0.05], colour)
  k.quad('beans', [u + half * 0.3, top - 0.04, v + deep - 0.05], [u + half, top - 0.04, v + deep - 0.05], [u + half, top - 0.04, v - deep + 0.05], [u + half * 0.3, top - 0.04, v - deep + 0.05], turned)
  const legs = whole ? 6 : 3
  for (let i = 0; i < legs; i++) for (const side of [-1, 1]) {
    const x = u - half + 0.1 + i * (2 * half - 0.2) / (legs - 1)
    k.box('painted', [x - 0.04, Y - 0.2, v + side * (deep - 0.05) - 0.04], [x + 0.04, top - 0.1, v + side * (deep - 0.05) + 0.04], DARK, 'tb')
  }
  if (whole) for (let i = 0; i < 5; i++) strut(k, 'boards', [u - half + 0.1 + i * 1.56, Y + 0.05, v + deep - 0.05], [u - half + 1.66 + i * 1.56, top - 0.16, v + deep - 0.05], 0.04, 0.04, DARK)
}

/** A bicycle with three bundles wrapped in straw, as goods travel on these hills. Its wheels stand on nought and it points along z. */
function bicycle(clay: Clay) {
  for (const z of [-0.52, 0.52]) {
    clay.skin('iron', 18, 5, (p, q, out) => { const [a, b] = [p * 6.2832, q * 6.2832]; const r = 0.33 + Math.cos(b) * 0.018; return out.set(Math.sin(b) * 0.018, 0.35 + Math.sin(a) * r, z + Math.cos(a) * r) }, '#1b1b1c')
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI; clay.bar('steel', [0, 0.35 - Math.sin(a) * 0.32, z - Math.cos(a) * 0.32], [0, 0.35 + Math.sin(a) * 0.32, z + Math.cos(a) * 0.32], 0.004, '#9a9da0', 3) }
  }
  const tubes: [Three, Three][] = [[[0, 0.35, -0.52], [0, 0.78, -0.17]], [[0, 0.3, -0.04], [0, 0.88, -0.2]], [[0, 0.3, -0.04], [0, 0.78, 0.34]], [[0, 0.78, -0.17], [0, 0.82, 0.32]], [[0, 0.35, 0.52], [0, 0.98, 0.3]], [[0, 0.35, -0.52], [0, 0.3, -0.04]]]
  for (const [a, b] of tubes) clay.bar('paint', a, b, 0.018, '#8d2f22', 6)
  clay.bar('steel', [-0.27, 0.99, 0.24], [0.27, 0.99, 0.24], 0.014, '#b9bcc0', 5)
  clay.ball('skin', [0, 0.91, -0.22], [0.08, 0.04, 0.14], '#211a17', 7)
  clay.box('iron', [-0.16, 0.7, -0.92], [0.16, 0.73, -0.3], '#2a2a2b')
  for (const [x, y] of [[-0.3, 0.72], [0.3, 0.72], [0, 1]] as const) {
    clay.tube('thatch', [[x, y, -1.05, 0.06], [x, y, -0.96, 0.2], [x, y, -0.6, 0.235], [x, y, -0.24, 0.2], [x, y, -0.15, 0.06]], '#cdb27a', 10, 8, [0, 1, 0])
    for (const z of [-0.82, -0.4]) clay.tube('canvas', [[x, y, z - 0.015, 0.235], [x, y, z + 0.015, 0.235]], '#6d4a2e', 10, 1, [0, 1, 0])
  }
}

const LAND = new Color('#7c9460')
/** A globe to find other countries on, with land of no true shape, and a post whose arms point there. */
function globe(clay: Clay) {
  const [y, r] = [1.95, 0.9]
  const n = new Vector3()
  const sea = [new Color('#3f6789'), new Color('#537d9e')]
  const land = (at: Vector3) => {
    n.copy(at).sub(new Vector3(0, y, 0)).normalize()
    const h = Math.sin(n.x * 3.1 + 1) * Math.cos(n.y * 2.7 - 0.4) + 0.7 * Math.sin(n.z * 4.3 + n.x * 2.2) + 0.45 * Math.sin(n.y * 6.1 + n.z * 3.3)
    return h > 0.42 ? LAND : sea[h > 0 ? 1 : 0]
  }
  clay.ball('painted', [0, y, 0], [r, r, r], land, 40)
  clay.turned('concrete', [0, 0], [[0.62, 0], [0.62, 0.22], [0.5, 0.26], [0.16, 0.3], [0.11, 0.8], [0.14, 0.98]], '#a89a88', 16)
  const [c, s] = [Math.cos(0.41), Math.sin(0.41)]
  clay.skin('gilt', 44, 6, (p, q, out) => { const [a, b] = [p * 6.2832, q * 6.2832]; const far = r + 0.075 + Math.cos(b) * 0.032; const [x, h] = [Math.sin(a) * far, Math.cos(a) * far]; return out.set(x * c - h * s, y + x * s + h * c, Math.sin(b) * 0.032) }, '#b08a4a')
}
function signpost(clay: Clay) {
  clay.bar('boards', [0, -0.2, 0], [0, 3.5, 0], 0.07, DARK, 7)
  for (const [y, turn, colour] of [[3.1, 0.5, '#b04e34'], [2.72, 2.5, '#4f7397'], [2.34, -0.6, '#c98a2c'], [1.96, 3.7, '#6f8a5c']] as const) clay.within(stand([0, y, 0], turn), () => {
    clay.box('painted', [0.06, -0.13, -0.025], [1.05, 0.13, 0.025], colour)
    clay.face('painted', [[1.05, -0.13, 0.025], [1.25, 0, 0.025], [1.05, 0.13, 0.025]], colour)
    clay.face('painted', [[1.05, 0.13, -0.025], [1.25, 0, -0.025], [1.05, -0.13, -0.025]], colour)
    for (const z of [0.027, -0.027]) clay.face('painted', z > 0 ? [[0.25, -0.02, z], [0.85, -0.02, z], [0.85, 0.02, z], [0.25, 0.02, z]] : [[0.85, -0.02, z], [0.25, -0.02, z], [0.25, 0.02, z], [0.85, 0.02, z]], '#e4dccb')
  })
}

/** A blackboard on an easel with five bars in chalk, each a year: two bad ones, and then it goes up. */
function easel(clay: Clay) {
  for (const x of [-0.85, 0.85]) clay.bar('boards', [x, 0, 0.16], [x * 0.9, 2.15, -0.06], 0.035, DARK, 5)
  clay.bar('boards', [0, 0, -0.75], [0, 2.1, -0.1], 0.035, DARK, 5)
  clay.within(stand([0, 0.75, 0.1], 0, 1, -0.1), () => {
    clay.box('boards', [-1.08, -0.06, -0.03], [1.08, 1.36, 0.02], '#8d6440')
    clay.face('painted', [[-1, 0, 0.025], [1, 0, 0.025], [1, 1.3, 0.025], [-1, 1.3, 0.025]], '#26352f')
    const chalk = (x0: number, x1: number, y0: number, y1: number, colour = '#dfe0d6') => clay.face('painted', [[x0, y0, 0.03], [x1, y0, 0.03], [x1, y1, 0.03], [x0, y1, 0.03]], colour)
    for (const [i, tall] of [0.36, 0.22, 0.3, 0.68, 0.92].entries()) chalk(-0.82 + i * 0.23, -0.66 + i * 0.23, 0.18, 0.18 + tall, i === 4 ? '#dcae4e' : '#dfe0d6')
    chalk(-0.9, 0.36, 0.145, 0.16)
    chalk(-0.9, -0.885, 0.145, 1.16)
    for (const [i, wide] of [0.38, 0.27, 0.42, 0.2].entries()) chalk(0.45, 0.45 + wide, 1.02 - i * 0.17, 1.045 - i * 0.17)
  })
}

/** Everybody, where they are at work. */
function everybody(work: Work) {
  const { whole, detail } = work
  const next = numbers(77)
  const people: Somebody[] = []
  const mentors: Somebody[] = []
  const place = (x: number, y: number, z: number, turn = 0): Three => { const t = TABLE.turn + turn; return [TABLE.u + Math.cos(t) * x + Math.sin(t) * z, Y + y, TABLE.v - Math.sin(t) * x + Math.cos(t) * z] }
  // four with ideas face four who have made the mistakes already
  const seats = whole ? [-2.1, -0.7, 0.75, 2.1] : [-1.4, 0.9]
  seats.forEach((x, i) => {
    people.push({ at: place(x, -0.02, -0.92), turn: TABLE.turn, pose: i % 2 ? 'write' : 'lean', who: 11 + i * 5, dress: i % 2 === 0, wrap: i === 2 ? '#c98a2c' : undefined })
    mentors.push({ at: place(x + 0.12, -0.02, 0.92), turn: TABLE.turn + Math.PI, pose: i % 2 ? 'lean' : 'sit', who: 4 + i * 7, dress: i === 1 || i === 2 })
  })
  // the lesson: they sit on the broad steps, and the teacher stands at the board
  const listeners = whole ? 13 : detail.shadows ? 6 : 3
  for (let i = 0; i < listeners; i++) {
    const row = i % SEAT.many
    const u = 12.4 + (i * 0.83 + row * 0.37) * (whole ? 1 : 1.6)
    const [v, y] = [EDGES.cd + row * SEAT.deep + 0.32, LEVELS.c - (row + 1) * SEAT.high + 0.05]
    people.push({ at: [u, y, v], turn: Math.atan2(BOARD.u - u, BOARD.v - v) * 0.62 + (next() % 5 - 2) * 0.06, pose: i % 4 === 1 ? 'write' : i % 5 === 3 ? 'lean' : 'sit', who: next(), dress: i % 2 === 0, wrap: i % 6 === 2 ? '#b04e34' : undefined })
  }
  people.push({ at: [BOARD.u + 0.1, Y, BOARD.v - 1.5], turn: 1.5, pose: 'teach', who: 8, top: '#c98a2c', dress: true, tall: 1.03 })
  // the baker, who shows her second oven to whoever comes
  const [, second] = OVENS
  people.push({ at: [second.u - 1.35, LEVELS.c + 0.06, second.v + 1.75], turn: 0.1, pose: 'teach', who: 14, dress: true, apron: true, top: '#b04e34', wrap: '#e6dcc4' })
  if (whole) {
    people.push({ at: [BAKERY.u0 + 1.15, LEVELS.c + 0.06, 14.9], turn: 2.9, pose: 'carry', who: 25, apron: true })
    mentors.push({ at: [26.7, LEVELS.c, 18.3], turn: 2.6, pose: 'carry', who: 9 })
    people.push({ at: [31.6, LEVELS.c, 17.9], turn: 3.9, pose: 'talk', who: 31, dress: true })
  }
  // at the stall and the beds, on the stairs, before the doors
  const about: [number, number, number, number, Somebody['pose'], boolean?][] = [
    [25.2, Y, 32.1, 3.7, 'talk', true], [17.4, Y, 36.1, 3.1, 'carry'],
    [0.5, LEVELS.c, 20.3, 0.1, 'walk', true], [-5.2, LEVELS.c, 15.6, 1.1, 'talk'], [-4.3, LEVELS.c, 16.3, -2.1, 'stand', true], [-12.2, LEVELS.b + FLOOR, 4.6, 0.3, 'stand'], [14.9, LEVELS.c + FLOOR, 18.4, 0.1, 'talk', true], [13.8, LEVELS.c + FLOOR, 18.8, 1.5, 'stand'],
    [-0.4, LEVELS.b, 2.4, 3.0, 'walk'], [22.6, Y, 27.2, -0.9, 'walk', true], [23.2, Y, 27.9, -0.9, 'walk'], [-9.5, LEVELS.b + FLOOR, 4.9, -0.4, 'talk', true], [0.6, LEVELS.a, -10, 0.2, 'walk', true], [11.2, LEVELS.a + FLOOR, -8.6, 0.2, 'stand'], [-13, Y, 30.5, 1.7, 'walk'],
  ]
  for (const [u, y, v, turn, pose, dress] of about.slice(0, whole ? about.length : detail.shadows ? 4 : 1)) people.push({ at: [u, y, v], turn, pose, dress, who: next() })
  const inside: Somebody[] = []
  if (whole) for (const { u, v, level } of HALLS) for (const [x, z] of [[-7.6, 1], [-5.9, -1], [-3.9, 1.1], [4.2, -0.9], [5.9, 1], [7.5, 1.2]]) inside.push({ at: [u + x, level + FLOOR - 0.02, v + z], turn: x < 0 ? -1.57 : 1.57, pose: x % 2 > 0.5 ? 'write' : 'sit', who: next(), dress: z > 0 })
  crowd(work, people, mentors, inside)
}

/** The yard below the halls and all that goes on in it. */
export function yard(work: Work) {
  const { k, to, whole, detail, random } = work
  const clay = new Clay(whole ? 1 : 0.6)
  const put = ({ u, v, turn = 0 }: { u: number; v: number; turn?: number }, draw: (clay: Clay) => void, y = Y) => clay.within(stand([u, y, v], turn), () => draw(clay))
  put(TABLE, table)
  put(BOARD, easel)
  put(STALL, stall)
  put({ u: 22.3, v: 33.4, turn: 2.3 }, bicycle)
  put(GLOBE, globe)
  put({ u: -2.2, v: 32.4 }, signpost)
  // two round beds edged with brick, to sit on
  for (const [u, v, r] of [[30.9, 34.2, 1.5], [10.6, 34.9, 1.2]] as const) clay.turned('handmade', [u, v], [[r, Y - 0.2], [r, Y + 0.45], [r - 0.3, Y + 0.45], [r - 0.3, Y + 0.3], [0, Y + 0.34]], '#a9755a', 22)
  clay.raise(to, 'own yard')
  k.group = 'own beds'
  for (const each of BEDS) bed(work, each)
  const baskets = agaseke().shapes()
  const stands = [[0.5, 1], [0.85, 0.45], [1.2, -0.1]].flatMap(([y, z], row) => Array.from({ length: whole ? 9 : 5 }, (_, i) => {
    const [x, t] = [-1.9 + i * 3.8 / (whole ? 8 : 4), STALL.turn]
    return { at: [STALL.u + Math.cos(t) * x + Math.sin(t) * z, Y + y, STALL.v - Math.sin(t) * x + Math.cos(t) * z] as const, turn: random() * 6, size: 0.36 + random() * 0.14 + (row === 2 ? 0.06 : 0), colour: new Color('#ffffff').multiplyScalar(0.82 + random() * 0.18) }
  }))
  stands.push(...[[23.1, 29.3, 0.8], [23.7, 28.5, 0.62], [28.9, 27.6, 0.74]].map(([u, v, size]) => ({ at: [u, Y, v] as const, turn: u, size, colour: new Color('#ffffff') })))
  for (const [finish, shape] of baskets) to.crowd(to.shape(`agaseke ${finish}`, () => shape), stands, { name: 'own baskets', frame: 'building', finish, casts: detail.shadows !== false, receives: true })
  everybody(work)
}
