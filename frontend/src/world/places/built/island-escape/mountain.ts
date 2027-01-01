import type { Work } from '../kind'
import { MOUNTAIN, OUT } from './measures'
import { joined, mix, rgb, sheet } from './sheet'
import { smooth } from '../../kit/noise'

// Otemanu as it is seen from the east: a black tower, lopsided, on a green skirt cut by ravines. Drawn for an eye three kilometres off and more.
// Its own axes: `near` runs towards the beach and `right` to the north, in metres from the middle of the tower.

const RAD = Math.PI / 180
const [EU, EV] = [-Math.sin(OUT * RAD), Math.cos(OUT * RAD)]
/** From its own axes to the place's. */
const stand = (near: number, right: number): readonly [number, number] => [MOUNTAIN[0] + EU * near + EV * right, MOUNTAIN[1] + EV * near - EU * right]

const fract = (x: number) => x - Math.floor(x)
const chance = (x: number, y: number) => fract(Math.sin(x * 127.1 + y * 311.7) * 43758.5453)
function noise(x: number, y: number) {
  const [i, j] = [Math.floor(x), Math.floor(y)]
  const [a, b] = [x - i, y - j].map((t) => t * t * (3 - 2 * t))
  const row = (n: number) => chance(i, n) + (chance(i + 1, n) - chance(i, n)) * a
  return row(j) + (row(j + 1) - row(j)) * b
}
/** The higher of two, without a crease between them. */
const over = (a: number, b: number, soft = 40) => Math.max(a, b) + Math.max(0, soft - Math.abs(a - b)) ** 2 / soft / 4 * smooth(0, 120, Math.max(a, b))

/** The green slopes, without the tower. */
function skirt(near: number, right: number) {
  const turn = Math.atan2(right, near)
  const far = Math.hypot(near / 1060, right / 1180)
  // eleven ravines run down it, deepest half way
  const wander = turn * 11 / (Math.PI * 2) + 0.9 * noise(near / 420 + 9, right / 420)
  const rib = 0.5 + 0.5 * Math.cos(wander * 1.6 * Math.PI * 2)
  const slope = Math.max(0, 1 - far)
  let y = 440 * slope ** 1.28 * (1 - 0.34 * (1 - rib) ** 1.5 * smooth(0, 0.3, slope) * smooth(1, 0.62, slope))
  // the flat-topped shoulder on the right, and the long ridge that sinks to the sea on the left
  const shoulder = 318 * smooth(390, 150, Math.abs(right - 880)) * smooth(620, 150, Math.abs(near + 120)) * (0.9 + 0.1 * noise(right / 90, near / 90))
  const along = Math.min(1, Math.max(0, (-right - 420) / 2100))
  const crest = (262 - 70 * along + 46 * (noise(right / 210, 3) - 0.5) + 26 * (noise(right / 70, 8) - 0.5)) * smooth(-2560, -1900, right) * smooth(-150, -700, right)
  const ridge = crest * Math.max(0, 1 - (Math.abs(near + 160 + 120 * Math.sin(right / 500)) / 640) ** 1.25) * (0.82 + 0.18 * Math.abs(Math.sin(right / 105 + noise(right / 300, near / 200) * 3)))
  y = over(over(y, shoulder, 60), ridge, 60)
  return y * (0.93 + 0.14 * noise(near / 130, right / 130)) + 10 * (noise(near / 45, right / 45) - 0.5) * smooth(0, 60, y)
}
/** Metres over the lagoon at a spot of the place, as far as it is ours: nought or less beyond it. */
export function rise(u: number, v: number) {
  const [du, dv] = [u - MOUNTAIN[0], v - MOUNTAIN[1]]
  return skirt(du * EU + dv * EV, du * EV - dv * EU)
}

const [FOREST, SUNLIT, FERN, BASALT, BARE, MOSS] = ['#35502f', '#5f7d3e', '#7f9150', '#494440', '#7c6d5d', '#5a6b3c'].map(rgb)

/** One side of a tower: half its width at its foot and at its head, and how quickly it draws in from the one to the other. */
interface Side { foot: number; head: number; bend: number; /** Ledges by which it is wider further down, as the left side of the highest is. */ ledges?: number }
function reach({ foot, head, bend, ledges = 0 }: Side, share: number) {
  const round = Math.sqrt(Math.max(0.03, 1 - Math.max(0, (share - 0.88) / 0.12) ** 2))
  return (head + (foot - head) * (1 - share) ** bend + ledges * (smooth(0.58, 0.5, share) + 0.8 * smooth(0.8, 0.73, share))) * round
}
/** A tower of rock: where it stands, from where to where it rises, and its sides to the right, to the left and to the front and back. */
interface Tower { near: number; right: number; foot: number; top: number; east: Side; west: Side; deep: Side; seed: number }
const side = (foot: number, head: number, bend: number, ledges = 0): Side => ({ foot, head, bend, ledges })
const TOWERS: readonly Tower[] = [
  { near: 0, right: 0, foot: 290, top: 727, seed: 1, east: side(250, 70, 3.1), west: side(330, 54, 2.9, 42), deep: side(250, 66, 2.8) },
  { near: 30, right: -184, foot: 250, top: 566, seed: 2, east: side(170, 30, 1.2), west: side(220, 24, 1.35), deep: side(190, 30, 1.3) },
  { near: 10, right: -318, foot: 170, top: 470, seed: 3, east: side(210, 32, 1.1), west: side(190, 22, 1.25), deep: side(210, 44, 1.3) },
  { near: -10, right: -418, foot: 130, top: 408, seed: 4, east: side(200, 32, 1), west: side(190, 20, 1.2), deep: side(220, 42, 1.3) },
  { near: 0, right: -540, foot: 100, top: 338, seed: 5, east: side(220, 34, 1), west: side(220, 26, 1.1), deep: side(230, 46, 1.2) },
  { near: 60, right: 182, foot: 200, top: 440, seed: 6, east: side(190, 30, 1.3), west: side(100, 24, 0.9), deep: side(130, 32, 1.1) },
]
function tower({ near, right, foot, top, east, west, deep, seed }: Tower, sea: number, round: number, rows: number) {
  return sheet(round, rows, (s, t) => {
    const a = s * Math.PI * 2
    const [aside, front] = [Math.sin(a), Math.cos(a)]
    const share = t ** 0.82
    const width = reach(aside > 0 ? east : west, share)
    // squarer than an oval, and torn by flutes and ledges
    const square = (Math.abs(aside) ** 2.7 + Math.abs(front) ** 2.7) ** (-1 / 2.7)
    const k = (s % 1) * 26
    const flute = (noise(Math.min(k, 26 - k) * (aside > 0 ? 1 : 1.13) + seed * 17 + (aside > 0 ? 40 : 0), share * 2.2 + seed) - 0.5) * 0.34 + (noise(aside * 9 + seed * 5, share * 9 + front * 4) - 0.5) * 0.16
    const r = square * (1 + flute * smooth(1.02, 0.8, share))
    const y = foot + (top - foot) * share + (noise(aside * 5 + seed, front * 5) - 0.5) * 16 * smooth(0.3, 0.9, share)
    const [u, v] = stand(near + front * reach(deep, share) * r, right + aside * width * r)
    const ledge = smooth(0.56, 0.7, noise(aside * 7 + seed * 3, share * 12)) * smooth(0.98, 0.5, share)
    const rock = mix(BASALT, BARE, noise(aside * 6 + seed, share * 3 + front * 3) * 1.3 - 0.2)
    const green = Math.max(ledge * 0.85, smooth(0.965, 0.99, share), smooth(0.3, 0.12, share + 0.14 * noise(aside * 8, front * 8)))
    return { p: [u, sea + y, v], colour: mix(rock, share < 0.3 ? FOREST : MOSS, green) }
  })
}

/** The whole of it, from the lagoon up. */
export function mountain({ to, whole, detail }: Work, sea: number) {
  const [across, back] = whole ? [128, 48] : detail.shadows ? [84, 34] : [52, 20]
  const slopes = sheet(across, back, (s, t) => {
    // closer together where the tower stands
    const [x, z] = [s * 2 - 1, t * 2 - 1]
    const [right, near] = [-700 + 1950 * (0.45 * x + 0.55 * x ** 3) + 700 * (1 - x * x) * 0.9, 1100 * (0.6 * -z + 0.4 * -(z ** 3))]
    const y = skirt(near, right)
    const e = 24
    const steep = Math.hypot(skirt(near + e, right) - y, skirt(near, right + e) - y) / e
    const open = noise(near / 160 + 4, right / 160)
    let colour = mix(FOREST, SUNLIT, noise(near / 75, right / 75) * 1.1 - 0.15)
    colour = mix(colour, FERN, smooth(0.55, 0.75, open) * smooth(90, 200, y) * 0.8)
    colour = mix(colour, mix(BASALT, BARE, noise(right / 20, y / 60)), smooth(0.95, 1.35, steep) * smooth(190, 300, y) * 0.8)
    const [u, v] = stand(near, right)
    return { p: [u, sea + (y > 1 ? y : -8), v], colour }
  })
  const [round, rows] = whole ? [72, 36] : detail.shadows ? [40, 20] : [28, 14]
  const shapes = [slopes, ...TOWERS.map((each, i) => tower(each, sea, i ? Math.round(round * 0.5) : round, i ? Math.round(rows * 0.5) : rows))]
  to.add(joined(shapes), { name: 'own peak', frame: 'building', finish: 'crag' })
}

/** A few roofs along the far shore, and one white spire, each a dot or two. */
export function village({ k, random }: Work, sea: number) {
  k.group = 'own far village'
  const box = ([u, v]: readonly [number, number], wide: number, high: number, wall: string, roof: string) => {
    k.box('stucco', [u - wide / 2, sea, v - wide / 2], [u + wide / 2, sea + high, v + wide / 2], wall)
    k.lathe('stucco', u, v, [[wide * 0.8, sea + high], [0, sea + high * 1.8]], roof, 4)
  }
  for (let i = 0; i < 26; i++) {
    const right = -2300 + random() * 4200
    const near = [1060, 1000, 930].find((each) => skirt(each, right) > 1.5) ?? 700
    if (skirt(near, right) > 1 && skirt(near, right) < 40) box(stand(near + 14, right), 8 + random() * 7, 5 + random() * 3, '#d9cfbb', ['#8a4f3c', '#74695c', '#9a8d78'][i % 3])
  }
  const [u, v] = stand(1000, 420)
  box([u, v], 9, 15, '#e6e0d2', '#a84a36')
  k.lathe('stucco', u, v, [[3, sea + 15], [0, sea + 31]], '#a84a36', 4)

}
