import { Color, Matrix4 } from 'three'
import type { Stand } from '../../kit/parts'
import type { Work } from '../kind'
import { bearing, DECK, finely, quay, TOWARDS, turnTo } from './measures'
import { type Person, shade } from './people'
import { type At, Solid } from './Solid'

// What children bring to a harbour on a fine morning: chalk, sand, wheels of every size, balloons, a kite, a dog, and the gulls that come for crumbs.

type Flat = readonly [x: number, z: number]
const TAU = Math.PI * 2
const circle = (x: number, z: number, r: number, n = 18, from = 0, to = TAU): Flat[] => Array.from({ length: n + 1 }, (_, i) => [x + Math.cos(from + (to - from) * i / n) * r, z + Math.sin(from + (to - from) * i / n) * r])

/** Lines drawn on the ground with a thick piece of chalk. x is to the right and z towards whoever looks at the drawing. */
function chalk(s: Solid, line: readonly Flat[], colour: string, wide = 0.075) {
  const edge = (way: number): At[] => line.map(([x, z], i) => {
    const [[a, b], [c, d]] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]]
    const long = Math.hypot(c - a, d - b) || 1
    return [x - (d - b) / long * wide / 2 * way, 0.034, z + (c - a) / long * wide / 2 * way]
  })
  const [l, r] = [edge(1), edge(-1)]
  const marks = (...points: At[]) => points.map(([x, , z]) => [x, z] as const)
  for (let i = 0; i + 1 < line.length; i++) s.sheet('chalk', [l[i], l[i + 1], r[i + 1], r[i]], marks(l[i], l[i + 1], r[i + 1], r[i]), colour)
}
/** The same, rubbed over the whole of a shape. */
const rubbed = (s: Solid, ring: readonly Flat[], colour: string) => {
  const area = ring.reduce((sum, [x, z], i) => sum + x * ring[(i + 1) % ring.length][1] - ring[(i + 1) % ring.length][0] * z, 0)
  const face = (area < 0 ? ring : [...ring].reverse()).map(([x, z]): At => [x, 0.031, z])
  s.sheet('chalk', face, face.map(([x, , z]) => [x + 200, z] as const), colour)
}
const [WHITE, ROSE, SKY, SUN, LEAF, CORAL] = ['#ece9e0', '#d98aa0', '#7fb2d6', '#e4bf55', '#8fbf7c', '#dc7f5c']
type Drawing = 'sun' | 'house' | 'cat' | 'fish' | 'rainbow' | 'flower' | 'boat' | 'hop' | 'snail' | 'bear'
function drawing(s: Solid, what: Drawing) {
  if (what === 'sun') {
    rubbed(s, circle(0, 0, 0.5), SUN)
    chalk(s, circle(0, 0, 0.55), SUN)
    for (let i = 0; i < 11; i++) chalk(s, [0.72, 1.05 + (i % 2) * 0.22].map((r): Flat => [Math.cos(i / 11 * TAU) * r, Math.sin(i / 11 * TAU) * r]), i % 2 ? CORAL : SUN)
  } else if (what === 'house') {
    rubbed(s, [[-0.7, 0.8], [0.7, 0.8], [0.7, -0.2], [-0.7, -0.2]], SKY)
    chalk(s, [[-0.7, 0.8], [0.7, 0.8], [0.7, -0.2], [-0.7, -0.2], [-0.7, 0.8]], WHITE)
    chalk(s, [[-0.9, -0.2], [0, -1], [0.9, -0.2]], CORAL, 0.11)
    chalk(s, [[-0.14, 0.8], [-0.14, 0.25], [0.2, 0.25], [0.2, 0.8]], CORAL)
    chalk(s, [[0.45, -0.62], [0.45, -1.05], [0.52, -1.2], [0.4, -1.35], [0.55, -1.5]], WHITE, 0.05)
  } else if (what === 'cat') {
    chalk(s, circle(0, -0.5, 0.36, 16), ROSE)
    for (const way of [-1, 1]) {
      chalk(s, [[way * 0.32, -0.66], [way * 0.34, -1.05], [way * 0.1, -0.84]], ROSE)
      chalk(s, [[way * 0.12, -0.44], [way * 0.6, -0.5]], WHITE, 0.035)
      chalk(s, [[way * 0.12, -0.38], [way * 0.6, -0.34]], WHITE, 0.035)
      rubbed(s, circle(way * 0.14, -0.56, 0.05, 6), WHITE)
    }
    chalk(s, [[-0.26, -0.24], [-0.46, 0.4], [-0.3, 0.8], [0.3, 0.8], [0.46, 0.4], [0.26, -0.24]], ROSE)
    chalk(s, [[0.42, 0.7], [0.8, 0.6], [0.9, 0.2], [0.7, -0.05]], ROSE)
  } else if (what === 'fish') {
    const line = circle(0, 0, 1, 20).map(([x, z]): Flat => [x * 0.9, z * 0.42])
    rubbed(s, line, '#6aa8c8')
    chalk(s, line, WHITE)
    chalk(s, [[-0.85, 0], [-1.35, -0.4], [-1.25, 0], [-1.35, 0.4], [-0.85, 0]], WHITE)
    for (const x of [-0.4, -0.1, 0.2]) chalk(s, circle(x, 0, 0.26, 7, -1.1, 1.1), SUN, 0.05)
    for (const [x, z] of [[1.2, -0.3], [1.35, -0.62], [1.25, -0.9]]) chalk(s, circle(x, z, 0.08, 8), WHITE, 0.035)
  } else if (what === 'rainbow') [CORAL, SUN, LEAF, SKY, '#a98fc8'].forEach((colour, i) => chalk(s, circle(0, 0.7, 1.5 - i * 0.17, 20, Math.PI, TAU), colour, 0.16))
  else if (what === 'flower') {
    for (let i = 0; i < 6; i++) chalk(s, circle(Math.cos(i / 6 * TAU) * 0.36, -0.4 + Math.sin(i / 6 * TAU) * 0.36, 0.2, 9), i % 2 ? ROSE : CORAL)
    rubbed(s, circle(0, -0.4, 0.17, 10), SUN)
    chalk(s, [[0, 0.1], [0.05, 0.5], [0, 1]], LEAF)
    chalk(s, [[0.02, 0.6], [0.34, 0.38], [0.02, 0.72]], LEAF)
  } else if (what === 'boat') {
    chalk(s, [[-1, 0.3], [-0.7, 0.75], [0.7, 0.75], [1, 0.3], [-1, 0.3]], CORAL, 0.1)
    chalk(s, [[0, 0.3], [0, -1.1], [0.75, 0.1], [0.05, 0.1]], WHITE)
    chalk(s, [[-0.06, -0.95], [-0.6, 0.1], [-0.06, 0.1]], WHITE)
    chalk(s, Array.from({ length: 16 }, (_, i): Flat => [-1.5 + i * 0.2, 1 + (i % 2) * 0.13]), SKY)
  } else if (what === 'hop') {
    for (let i = 0; i < 8; i++) for (const x of i % 3 === 2 ? [-0.36, 0.36] : [0]) {
      const z = 2.6 - i * 0.72
      rubbed(s, [[x - 0.34, z + 0.34], [x + 0.34, z + 0.34], [x + 0.34, z - 0.34], [x - 0.34, z - 0.34]], [ROSE, SKY, SUN, LEAF][(i + (x > 0 ? 1 : 0)) % 4])
      chalk(s, [[x - 0.35, z + 0.35], [x + 0.35, z + 0.35], [x + 0.35, z - 0.35], [x - 0.35, z - 0.35], [x - 0.35, z + 0.35]], WHITE, 0.05)
    }
    chalk(s, circle(0, -3.1, 0.5, 14, Math.PI, TAU), WHITE)
  } else if (what === 'snail') {
    chalk(s, Array.from({ length: 34 }, (_, i): Flat => [Math.cos(i * 0.5) * (0.06 + i * 0.019), Math.sin(i * 0.5) * (0.06 + i * 0.019)]), '#a98fc8')
    chalk(s, [[-0.9, 0.66], [0.7, 0.66], [1.1, 0.4], [1.2, 0], [1.02, -0.02], [0.8, 0.4]], LEAF)
    for (const x of [1.05, 1.24]) chalk(s, [[x, 0], [x + 0.08, -0.34]], LEAF, 0.045)
  } else {
    chalk(s, circle(0, 0, 0.72), SUN)
    for (const way of [-1, 1]) {
      chalk(s, circle(way * 0.58, -0.66, 0.24, 12), SUN)
      rubbed(s, circle(way * 0.27, -0.14, 0.08, 8), WHITE)
    }
    rubbed(s, circle(0, 0.12, 0.13, 8), CORAL)
    chalk(s, circle(0, 0.12, 0.36, 9, 0.4, Math.PI - 0.4), CORAL)
  }
}

const wheel = (s: Solid, x: number, y: number, z: number, r: number, n: number) => s.pipe('lacquer', Array.from({ length: n + 1 }, (_, i): At => [x, y + Math.sin(i / n * TAU) * r, z + Math.cos(i / n * TAU) * r]), r * 0.075, '#1f2022', n > 9 ? 4 : 3)
/** A bicycle that looks towards z, on two wheels, or on three with a box in front for the children. */
export function bicycle(s: Solid, colour: string, n = 12, cargo = false) {
  wheel(s, 0, 0.34, -0.55, 0.32, n)
  if (!cargo) wheel(s, 0, 0.34, 0.55, 0.32, n)
  const tube = (line: At[], r = 0.022, tone = colour) => s.pipe('lacquer', line, r, tone, n > 9 ? 4 : 3)
  tube([[0, 0.34, -0.55], [0, 0.32, -0.06], [0, 0.74, -0.24], [0, 0.34, -0.55]])
  tube([[0, 0.32, -0.06], [0, 0.72, 0.33], [0, 0.7, -0.22]])
  tube([[0, 0.34, 0.55], [0, 0.78, 0.37], [0, 1, 0.3]])
  tube([[-0.28, 1, 0.14], [-0.2, 1.04, 0.28], [0, 1, 0.31], [0.2, 1.04, 0.28], [0.28, 1, 0.14]], 0.016, '#8f9698')
  s.box('dressed', [-0.07, 0.85, -0.38], [0.07, 0.9, -0.1], '#3b2a20', '')
  tube([[0, 0.74, -0.24], [0, 0.86, -0.27]], 0.016, '#8f9698')
  if (n > 9) {
    s.box('steel', [-0.06, 0.69, -0.86], [0.06, 0.705, -0.38], '#767c7e', '')
    for (const [z, way] of [[-0.55, -1], [0.55, 1]]) if (way < 0 || !cargo) s.pipe('lacquer', Array.from({ length: 6 }, (_, i): At => [0, 0.34 + Math.sin(0.5 + i * 0.45) * 0.37, z - Math.cos(0.5 + i * 0.45) * 0.37]), 0.018, colour, 4)
    s.pipe('steel', [[-0.1, 0.32, -0.06], [0.1, 0.32, -0.06]], 0.06, '#8f9698', 6)
  }
  if (!cargo) return
  for (const x of [-0.42, 0.42]) wheel(s, x, 0.27, 0.95, 0.25, n)
  for (const way of [-1, 1]) s.face('boards', way > 0 ? [[0.36, 0.34, 1.35], [0.36, 0.34, 0.5], [0.4, 0.86, 0.42], [0.4, 0.86, 1.48]] : [[-0.36, 0.34, 0.5], [-0.36, 0.34, 1.35], [-0.4, 0.86, 1.48], [-0.4, 0.86, 0.42]], '#a87a48')
  s.face('boards', [[-0.36, 0.34, 1.35], [0.36, 0.34, 1.35], [0.4, 0.86, 1.48], [-0.4, 0.86, 1.48]], '#b08450')
  s.face('boards', [[0.36, 0.34, 0.5], [-0.36, 0.34, 0.5], [-0.4, 0.86, 0.42], [0.4, 0.86, 0.42]], '#a87a48')
  s.face('dressed', [[-0.39, 0.74, 1.44], [0.39, 0.74, 1.44], [0.39, 0.74, 0.44], [-0.39, 0.74, 0.44]], '#4a3a2c')
}
function scooter(s: Solid, colour: string) {
  for (const z of [-0.33, 0.36]) wheel(s, 0, 0.09, z, 0.085, 8)
  s.box('lacquer', [-0.055, 0.085, -0.3], [0.055, 0.115, 0.26], colour, '')
  s.pipe('lacquer', [[0, 0.1, 0.36], [0, 0.78, 0.25]], 0.02, '#aeb4b6', 5)
  s.pipe('lacquer', [[-0.18, 0.78, 0.25], [0.18, 0.78, 0.25]], 0.02, shade(colour, 0.6), 5)
}
function pram(s: Solid, colour: string) {
  for (const x of [-0.24, 0.24]) for (const [z, r] of [[-0.3, 0.16], [0.34, 0.13]]) wheel(s, x, r, z, r, 9)
  for (const x of [-0.22, 0.22]) {
    s.pipe('steel', [[x, 0.14, 0.34], [x, 0.56, -0.12], [x, 1, -0.5]], 0.014, '#8f9698', 4)
    s.pipe('steel', [[x, 0.16, -0.3], [x, 0.56, 0.16]], 0.014, '#8f9698', 4)
  }
  s.pipe('dressed', [[-0.23, 1, -0.5], [0.23, 1, -0.5]], 0.02, '#33291f', 5)
  s.skin('dressed', 10, 4, (a, t) => [Math.sin(a * TAU) * 0.24 * (0.7 + 0.3 * t), 0.46 + t * 0.3, 0.08 + Math.cos(a * TAU) * 0.42 * (0.72 + 0.28 * t)], colour)
  s.skin('dressed', 10, 1, (a, t) => [Math.sin(a * TAU) * 0.24 * (1 - t), 0.75, 0.08 + Math.cos(a * TAU) * 0.42 * (1 - t)], '#e3dccb')
  // the hood, folded up behind the head
  s.skin('dressed', 8, 4, (a, t) => {
    const [turn, up] = [(a - 0.5) * Math.PI, t * 1.7]
    return [Math.sin(turn) * 0.255, 0.74 + Math.cos(turn) * Math.sin(up) * 0.34, -0.06 - Math.cos(turn) * Math.cos(up) * 0.34]
  }, shade(colour, 0.85), { flip: true })
}
/** A bunch of balloons over a hand, or one alone. */
function balloons(s: Solid, [x, y, z]: At, many: number, high: number, random: () => number, round = 10) {
  const tones = ['#c8402f', '#dba92f', '#3c7db0', '#4f9a68', '#d9789a', '#e8e2d2', '#8a5aa0', '#e07f3a']
  for (let i = 0; i < many; i++) {
    const [turn, r] = [i * 2.4, many > 1 ? 0.17 * Math.sqrt(i + 0.3) : 0]
    const [a, b, c] = [x + Math.sin(turn) * r * 1.25 + 0.1, y + high + (many > 1 ? Math.sin(i * 1.7) * 0.34 - r * 0.45 : 0), z + Math.cos(turn) * r * 1.25]
    const colour = tones[Math.floor(random() * 8)]
    s.skin('balloon', round, round - 3, (p, t) => {
      const up = (t - 0.5) * Math.PI
      const wide = Math.cos(up) * (1 + 0.16 * Math.sin(up)) * 0.155
      return [a + Math.sin(p * TAU) * wide, b + Math.sin(up) * 0.2, c + Math.cos(p * TAU) * wide]
    }, colour)
    s.pipe('dressed', [[a, b - 0.2, c], [x + (a - x) * 0.3, y + high * 0.45, z + (c - z) * 0.3], [x, y, z]], 0.005, '#d8d2c4', 3)
  }
}
function gull(s: Solid, flying: boolean) {
  const [white, grey] = ['#e9e7e0', '#9aa2a8']
  const y = flying ? 0 : 0.2
  s.skin('dressed', 7, 5, (a, t) => {
    const r = Math.sin(t * Math.PI) ** 0.7 * 0.075
    return [Math.sin(a * TAU) * r, y + Math.cos(a * TAU) * r + (flying ? 0 : t * 0.1), -0.2 + t * 0.4]
  }, (_, j) => (j < 2 ? grey : white), { flip: true })
  s.ball('dressed', [0, y + (flying ? 0.03 : 0.15), 0.21], [0.05, 0.052, 0.062], white, 7)
  s.pipe('dressed', [[0, y + (flying ? 0.02 : 0.145), 0.25], [0, y + (flying ? 0 : 0.125), 0.34]], [0.016, 0.004], '#d6a03a', 4)
  if (flying) for (const way of [-1, 1]) for (const flip of [false, true]) s.skin('dressed', 4, 1, (a, t) => [way * (0.05 + a * 0.62), y + 0.03 + Math.sin(a * 2.4) * 0.16, 0.1 + Math.sin(a * 2) * 0.05 - t * 0.17 * (1 - a * 0.75)], (i) => (i > 3 ? '#26282b' : grey), { flip: flip === way > 0 })
  else for (const x of [-0.025, 0.025]) s.pipe('dressed', [[x, 0, 0], [x, 0.16, -0.01]], 0.006, '#d6a03a', 3)
}
function dog(s: Solid) {
  const [coat, white] = ['#8a5a34', '#e6dfd0']
  s.pipe('dressed', [[0, 0.42, -0.27], [0, 0.44, -0.12], [0, 0.43, 0.12], [0, 0.46, 0.26]], [0.08, 0.1, 0.115, 0.09], coat, 8)
  s.ball('dressed', [0, 0.43, 0.25], [0.085, 0.11, 0.08], white, 8)
  s.pipe('dressed', [[0, 0.47, 0.24], [0, 0.62, 0.36]], [0.075, 0.06], coat, 7)
  s.ball('dressed', [0, 0.66, 0.4], [0.075, 0.075, 0.09], coat, 8)
  s.pipe('dressed', [[0, 0.64, 0.45], [0, 0.625, 0.56]], [0.045, 0.03], white, 6)
  s.ball('dressed', [0, 0.64, 0.575], [0.018, 0.016, 0.014], '#1a1412', 5)
  for (const x of [-1, 1]) {
    s.ball('dressed', [x * 0.075, 0.66, 0.37], [0.022, 0.07, 0.04], shade(coat, 0.7), 6)
    s.ball('dressed', [x * 0.035, 0.685, 0.475], [0.01, 0.012, 0.008], '#1a1412', 5)
    s.pipe('dressed', [[x * 0.055, 0.4, 0.2], [x * 0.06, 0.22, 0.24 + x * 0.09], [x * 0.06, 0.02, 0.24 + x * 0.14]], [0.042, 0.026, 0.024], x > 0 ? coat : white, 6)
    s.pipe('dressed', [[x * 0.055, 0.4, -0.22], [x * 0.06, 0.22, -0.28 - x * 0.08], [x * 0.06, 0.02, -0.26 - x * 0.12]], [0.05, 0.026, 0.024], coat, 6)
  }
  s.pipe('dressed', [[0, 0.47, -0.27], [0, 0.6, -0.38], [0, 0.72, -0.38]], [0.03, 0.022, 0.01], coat, 5)
}
/** A frame of old timber with sand in it, and more of it round about. */
function sand(s: Solid, random: () => number) {
  const [w, d] = [2.1, 1.4]
  for (const way of [-1, 1]) {
    s.box('boards', [-w, 0, way * d - 0.14], [w, 0.34, way * d + 0.14], '#9a7448', 'b')
    s.box('boards', [way * w - 0.14, 0, -d], [way * w + 0.14, 0.34, d], '#8f6a42', 'b')
  }
  s.skin('sand', 14, 10, (a, t) => [(a - 0.5) * 2 * w, 0.2 + 0.1 * Math.sin(a * 9 + t * 4) * Math.sin(t * 7) + 0.28 * Math.exp(-((a - 0.68) ** 2 + (t - 0.4) ** 2) * 60), (0.5 - t) * 2 * d], '#d9bd88', { metres: (a, t) => [a * 4, t * 3] })
  for (const [x, z, r, h] of [[-0.9, 0.2, 0.17, 0.26], [-0.5, -0.1, 0.17, 0.26], [-1, -0.4, 0.17, 0.26], [-0.72, -0.08, 0.13, 0.48]]) s.lathe('sand', [x, z], [[r, 0.12], [r * 0.8, 0.12 + h], [0, 0.13 + h]], '#cfb07a', 12)
  for (const [x, z, colour] of [[0.2, 0.7, '#c8402f'], [1.4, -0.7, '#3c7db0']] as const) {
    s.lathe('lacquer', [x, z], [[0.09, 0.22], [0.13, 0.46], [0.11, 0.46], [0.08, 0.26]], colour, 11)
    s.pipe('lacquer', [[x + 0.3, 0.24, z], [x + 0.5, 0.28, z + 0.34]], 0.014, '#dba92f', 5)
    s.ball('lacquer', [x + 0.27, 0.23, z - 0.05], [0.07, 0.02, 0.1], '#dba92f', 7)
  }
  for (let i = 0; i < 5; i++) { // what has been carried out on small shoes
    const [x, z, r] = [(random() - 0.5) * 6, d + 0.2 + random() * 1.1, 0.25 + random() * 0.5]
    const ring = circle(x, z, r, 10).slice(0, -1).map(([a, b]): At => [x + (a - x) * 1.7, 0.03, b])
    s.sheet('sand', ring.reverse(), ring.map(([a, , b]) => [a + 100, b] as const), '#cdb384')
  }
}

/** Sets all of it down, and says who came with it. */
export function outing(work: Work): Person[] {
  const { to, random, detail, flowers } = work
  if (!finely(detail)) return []
  const fine = detail.mouldings
  const s = new Solid(6)
  const all: Person[] = []
  /** Something at a spot of the quay or anywhere else, looking so many degrees from the north. */
  const put = ([u, v]: readonly [number, number], faces: number, make: () => void, y = 0.02) => {
    s.place = new Matrix4().makeTranslation(u, y, v).multiply(new Matrix4().makeRotationY(turnTo(faces)))
    make()
  }
  const who = ([u, v]: readonly [number, number], pose: Person['pose'], tall: number, faces: number, y = 0.02, colour?: string) => all.push({ at: [u, y, v], pose, tall, turn: turnTo(faces), ...(colour && { colour }) })
  const W = TOWARDS

  const west = (degrees: number, away: number) => bearing(degrees, away)
  for (const [spot, faces, what] of [
    [quay(93.4, 24.3), W - 20, 'sun'], [quay(96, 26.6), W - 8, 'bear'], [quay(94.6, 20.4), W + 10, 'house'], [quay(96.2, 7.6), W, 'rainbow'], [quay(95.4, -1.4), W + 6, 'fish'], [quay(95.6, -9.6), W, 'flower'], [quay(96.4, -12.6), W - 10, 'cat'], [quay(95.2, 35.4), W, 'snail'],
    [west(263.6, 86.2), 262, 'hop'], [west(260.4, 86.6), 258, 'house'], [west(258.2, 87.4), 266, 'sun'], [west(266.4, 87), 260, 'cat'], [west(262.2, 90.3), 262, 'fish'], [west(268.8, 86), 262, 'rainbow'], [west(256.2, 85.4), 262, 'flower'], [west(259, 83.2), 270, 'boat'], [west(254.6, 88), 262, 'snail'],
  ] as const) put(spot, faces, () => drawing(s, what))
  for (const [spot, faces, what] of [[quay(76.4, -13.4), 130, 'boat'], [quay(74.6, 2.6), W, 'bear']] as const) put(spot, faces, () => drawing(s, what), DECK + 0.01)
  who(quay(93.3, 23), 'kneel', 1.14, W + 92, 0.02, '#c77389')
  who(west(261.2, 87), 'kneel', 1.16, 200)
  who(west(262.8, 84.4), 'run', 1.2, 262, 0.02, '#cf9a2c')
  who(west(266, 84.5), 'kneel', 1.1, 300, 0.02, '#c9633a')

  put(quay(95.8, -18.6), W, () => sand(s, random))
  who(quay(95.5, -17.3), 'kneel', 1.05, W + 120, 0.22)
  who(quay(96.3, -19.2), 'kneel', 1.1, W - 60, 0.22, '#dba92f')
  who(quay(94, -20.8), 'stand', 1.7, W + 30)

  const n = fine ? 14 : 9
  for (const [spot, faces, colour, cargo] of [
    ...[0, 1, 2, 3, 4].map((i) => [quay(89.2, 26.4 - i * 0.62 - 9.6), W + 84 + i * 3, ['#a6322a', '#2d4a6a', '#3f6a55', '#c9952c', '#d8d4c8'][i], false] as const),
    [quay(91.6, 12.6), W + 70, '#2f4a3c', true], [west(256.4, 82.4), 210, '#7a2c24', true], ...[0, 1, 2, 3, 4, 5].map((i) => [west(270.4 + i * 0.5, 83), 350, ['#2d4a6a', '#c9952c', '#26282b', '#a6322a', '#5f8a7a', '#d8d4c8'][i], false] as const),
  ] as const) put(spot, faces, () => bicycle(s, colour, n, cargo))

  for (const [spot, faces, colour] of [[quay(96.3, 2.6), W + 78, '#c8402f'], [quay(94.2, 32.9), W - 80, '#3c7db0'], [west(264.8, 81.5), 190, '#4f9a68'], [bearing(40, 76.4), 120, '#dba92f']] as const) {
    const y = spot[1] === bearing(40, 76.4)[1] ? DECK + 0.02 : 0.02
    put(spot, faces, () => scooter(s, colour), y)
    who(spot, 'ride', 1.16, faces, y + 0.1)
  }
  for (const [spot, faces, colour, coat] of [[quay(95, 15.6), W - 86, '#3a4a66', '#b79a6c'], [west(269, 82.6), 236, '#8a3f34', '#516f86'], [bearing(20, 72.6), 110, '#4f6a55', '#a8503f']] as const) {
    put(spot, faces, () => pram(s, colour))
    const [a, b] = bearing(faces + 180, 0.94)
    who([spot[0] + a, spot[1] + b], 'push', 1.7, faces, 0.02, coat)
  }

  // somebody has balloons to give away, and some have had one
  const [cu, cv] = quay(95.9, -4.2)
  who([cu, cv], 'hold', 1.74, W + 20, 0.02, '#a8503f')
  const hand = (spot: readonly [number, number], faces: number, tall: number): At => {
    const [a, b] = bearing(faces, 0.2 * tall)
    return [spot[0] + a, 0.9 * tall, spot[1] + b]
  }
  s.place = new Matrix4()
  balloons(s, hand([cu, cv], W + 20, 1.74), fine ? 15 : 9, 1.55, random, fine ? 10 : 8)
  for (const [spot, faces, tall] of [[quay(95.2, -6), W + 200, 1.12], [quay(93.9, 21.6), W + 170, 1.15], [west(259.6, 82.4), 250, 1.15]] as const) {
    who(spot, 'hold', tall, faces)
    balloons(s, hand(spot, faces, tall), 1, 1.2, random)
  }

  // those who run: after each other, after the dog, and after the gulls
  for (const [spot, faces, tall] of [[quay(96, -7.8), W - 84, 1.2], [quay(95.3, -11.3), W - 80, 1.1], [quay(94.6, 9.6), W + 92, 1.22], [quay(96.9, 33.5), W + 100, 1.15], [quay(96.3, 35.6), W + 96, 1.08], [west(268.2, 86.4), 300, 1.2], [west(253, 84), 240, 1.14], [bearing(30, 79.6), 300, 1.15], [bearing(27, 78), 296, 1.1], [bearing(92, 78), 20, 1.2], [bearing(97, 84), 350, 1.1]] as const) who(spot, 'run', tall, faces)
  who(bearing(56, 73.5), 'run', 1.14, 130, DECK + 0.02)
  who(bearing(36, 70), 'run', 1.2, 230, DECK + 0.02)
  put(quay(95, -13.6), W - 84, () => dog(s))
  put(west(251.6, 82.4), 236, () => dog(s))
  for (const [r, at, turn] of [[97.9, 28.6, 20], [97.6, 29.6, 160], [97.4, 27.9, 250], [98.1, 13.6, 80], [97.8, -15, 300], [98.2, -24, 10]]) put(quay(r, at), turn, () => gull(s, false))
  for (const [spot, y, turn] of [[quay(101, 31), 3.4, 70], [quay(102.5, 28), 5, 95], [quay(104, 8), 7.5, 120], [quay(108, -18), 9, 60], [quay(106, -21), 7.6, 85], [west(248, 74), 15, 200], [west(276, 78), 17, 170], [quay(112, 36), 12, 110]] as const) put(spot, turn, () => gull(s, true), y)

  // a kite over the harbour, as red as the scarf, and the child who has it on a string
  const [ku, kv] = quay(95.5, -27)
  who([ku, kv], 'reach', 1.25, 300, 0.02, '#3c7db0')
  const kite: At = [ku - 17, 25, kv - 17]
  s.place = new Matrix4().makeTranslation(...kite).multiply(new Matrix4().makeRotationY(turnTo(W + 12))).multiply(new Matrix4().makeRotationX(-0.5)).multiply(new Matrix4().makeRotationZ(0.3))
  for (const [points, colour] of [[[[0, 1.5, 0], [-1, 0.3, 0], [0, 0.3, 0.16]], '#c8402f'], [[[0, 1.5, 0], [0, 0.3, 0.16], [1, 0.3, 0]], '#dba92f'], [[[-1, 0.3, 0], [0, -1.7, 0], [0, 0.3, 0.16]], '#dba92f'], [[[1, 0.3, 0], [0, 0.3, 0.16], [0, -1.7, 0]], '#3c7db0']] as [At[], string][]) s.face('canvas', points, colour)
  for (let i = 0; i < 9; i++) s.face('canvas', [[Math.sin(i * 0.8) * 0.3 - 0.16, -2.1 - i * 0.5, 0], [Math.sin(i * 0.8) * 0.3 + 0.16, -2 - i * 0.5, 0.02], [Math.sin(i * 0.8 + 0.4) * 0.3, -1.85 - i * 0.5, 0.05]], ['#c8402f', '#e8e2d2', '#3c7db0'][i % 3])
  s.place = new Matrix4()
  s.pipe('dressed', [[ku, 1.4, kv], [ku - 7, 9, kv - 7], kite], 0.012, '#d8d2c4', 3)

  // tubs of late flowers beside the ways in
  const doors = [...[21.3, 26.1].map((at) => quay(90.4, at)), ...[19.4, -21.9].map((at) => quay(95.4, at)), ...[251, 254.2, 269.6].map((degrees) => west(degrees, 83.6))]
  for (const [u, v] of doors) {
    s.lathe('boards', [u, v], [[0.5, 0], [0.62, 0.56], [0.55, 0.56], [0.53, 0.44]], '#8f6a42', fine ? 16 : 10)
    s.lathe('dressed', [u, v], [[0.55, 0.46], [0, 0.461]], '#3c3024', 10)
    flowers(Array.from({ length: fine ? 14 : 7 }, (_, i) => ({ at: [u + Math.sin(i * 2.4) * 0.14 * Math.sqrt(i), v + Math.cos(i * 2.4) * 0.14 * Math.sqrt(i)] as const, y: 0.5, size: 0.46, colour: ['#d9789a', '#e8e2d2', '#dba92f', '#a98fc8', '#7f9a52'][i % 5] })), 'flower', true)
  }
  s.raise(to, 'own outing')
  return fine ? all : all.filter(({ pose }, i) => pose !== 'run' || i % 2)
}

/** Rows of bicycles under the deck, in the shade. */
export function racks({ to, random }: Work) {
  const s = new Solid(3)
  bicycle(s, '#ffffff', 8)
  const stands: Stand[] = []
  for (const [side, from, end] of [[78, -24, 34], [355, -40, 30]] as const) for (let at = from; at < end; at += 0.8) if (random() < 0.62 && Math.abs(at % 14) > 2) {
    const [u, v] = bearing(side, side === 78 ? 59.4 : 58.4)
    const [p, q] = bearing(side + 90, at)
    stands.push({ at: [u + p, 0.02, v + q], turn: turnTo(side) + (random() - 0.5) * 0.14, colour: new Color(['#a6322a', '#2d4a6a', '#d8d4c8', '#26282b', '#3f6a55', '#c9952c'][Math.floor(random() * 6)]) })
  }
  s.raiseCrowd(to, 'own bicycles', stands, { spare: 'detail' })
}
