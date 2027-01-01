import { Color, Euler, Matrix4, Quaternion, Vector3 } from 'three'
import { ballOf, type Collector, type Placing } from '../../kit/parts'
import { chance } from '../../kit/random'
import { type Shape, shapeOf, values } from '../../kit/shape'
import type { Work } from '../kind'
import { BACK, FRONT, LEFT, POTS, RIGHT, VISITOR } from './measures'
import { blocksOf, type Crag, heapOf } from './crags'
import { cholla, creosote, fallen, type Fine, joshua, tuftOf, yucca } from './plants'
import { boulder, Mould } from '../../kit/Mould'
import { smooth } from '../../kit/noise'

/** How much a level can carry: shares of everything that is strewn, and how finely it is made. */
export interface Plenty { share: number; near: Fine; usual: Fine; far: Fine; grid: number }
export const plentyOf = ({ detail: { shadows, garden, corners } }: Pick<Work, 'detail'>): Plenty => (garden === 'whole'
  ? corners ? { share: 1.2, near: 2, usual: 1, far: 0, grid: 1.1 } : { share: 1, near: 2, usual: 1, far: 0, grid: 1.25 }
  : shadows ? { share: 0.46, near: 1, usual: 0, far: 0, grid: 2 } : { share: 0.22, near: 1, usual: 0, far: 0, grid: 2.6 })

interface Lie { at: readonly [u: number, y: number, v: number]; size: readonly [x: number, y: number, z: number]; turn?: number; lean?: readonly [x: number, z: number]; colour?: Color }

/** Sets many of one shape down, each turned, leaning and stretched in its own way. */
export function strew(to: Collector, key: string, make: () => Shape, lies: readonly Lie[], about: Omit<Placing, 'frame'>) {
  if (!lies.length) return
  const shape = to.shape(key, make)
  const [matrix, turn, euler, at, size] = [new Matrix4(), new Quaternion(), new Euler(), new Vector3(), new Vector3()]
  const matrices = new Float32Array(lies.length * 16)
  const colours = new Float32Array(lies.length * 3).fill(1)
  lies.forEach((lie, i) => {
    const { lean: [x, z] = [0, 0] } = lie
    matrix.compose(at.set(...lie.at), turn.setFromEuler(euler.set(x, lie.turn ?? 0, z, 'XZY')), size.set(...lie.size)).toArray(matrices, i * 16)
    lie.colour?.toArray(colours, i * 3)
  })
  const crowd = { count: lies.length, matrices, colours }
  to.model.parts.push({ ...about, frame: 'building', shape, crowd, ball: ballOf(to.model.shapes[shape], crowd) })
}

/** One stone that was chosen: its middle on the ground, half its length, height and depth, and how it lies. One that is `on` others rests on the highest of them under it. */
interface Stone { at: readonly [u: number, v: number]; half: readonly [number, number, number]; on?: true; turn?: number; lean?: readonly [number, number]; seed: number; square?: number }
/** Those that whoever arrives can count. The great pile leans on the right end of the house. */
export const STONES: readonly Stone[] = [
  { at: [-13.6, 12.8], half: [1.95, 1.35, 1.35], turn: 0.3, seed: 3 }, { at: [-10.9, 14.3], half: [0.9, 0.5, 0.75], turn: 1.2, seed: 5 }, { at: [-16.2, 14.6], half: [0.75, 0.5, 0.85], turn: 2.2, seed: 8 },
  { at: [16.4, 14.4], half: [1.5, 1.15, 1.25], turn: 0.8, seed: 12 }, { at: [18.9, 15.6], half: [0.8, 0.62, 0.85], turn: 0.1, seed: 14 }, { at: [14.2, 6.3], half: [1.9, 0.55, 1.1], turn: -0.2, seed: 17 },
  // under the free end
  { at: [12.6, 0.2], half: [1.5, 0.95, 1.7], turn: 0.5, seed: 21 }, { at: [19.6, -1.6], half: [1.6, 1.15, 1.4], turn: 1.5, seed: 24 }, { at: [6, -1.2], half: [0.8, 0.42, 0.9], turn: 0.9, seed: 26 },
  { at: [27.9, 2.4], half: [1.5, 1.05, 1.3], turn: 0.4, seed: 51 },
  // behind the left end and the middle
  { at: [-28.4, -5.4], half: [1.8, 1.15, 1.4], turn: 0.7, seed: 62 }, { at: [-25.8, 7.6], half: [1, 0.6, 0.85], turn: 1.9, seed: 65 }, { at: [-14.4, -10.4], half: [2.3, 1.7, 1.7], turn: 0.3, seed: 68 }, { at: [-14, -10.2], half: [1.4, 0.85, 1.2], on: true, turn: 0.6, seed: 69 }, { at: [-3.6, -11.4], half: [1.9, 1.5, 1.5], turn: 0.1, seed: 71 }, { at: [-0.6, -12], half: [1.2, 2, 1.3], turn: 0.2, seed: 73 },
  // near whoever arrives
  { at: [-15.4, 28], half: [1.5, 0.6, 1.1], turn: 0.5, seed: 90 }, { at: [-13.7, 29.5], half: [0.62, 0.34, 0.5], turn: 1.7, seed: 92 }, { at: [5.9, 27.6], half: [0.95, 0.42, 0.75], turn: 0.2, seed: 94 }, { at: [-3.6, 20.6], half: [0.7, 0.26, 0.55], turn: 1, seed: 96 },
  { at: [-25, 31], half: [1.45, 0.85, 1.15], turn: 0.5, seed: 76 }, { at: [15.6, 33.5], half: [1.25, 0.75, 1], turn: 1.4, seed: 79 }, { at: [17.9, 34.9], half: [0.6, 0.38, 0.55], turn: 0.4, seed: 81 }, { at: [-22.6, 32.6], half: [0.6, 0.35, 0.5], turn: 2.1, seed: 83 },
]

/** Blocks that lie where they are, so that the next can be set on top of them. */
class Heap {
  private readonly blocks: { u: number; v: number; half: readonly [number, number, number]; y: number; turn: number }[] = []

  /** The top of whatever lies at a spot, as worn blocks are shaped, or nothing. */
  private top(u: number, v: number) {
    let most = -Infinity
    for (const { u: p, v: q, half, y, turn } of this.blocks) {
      const [x, z] = [u - p, v - q]
      const [a, b] = [(x * Math.cos(turn) - z * Math.sin(turn)) / half[0], (x * Math.sin(turn) + z * Math.cos(turn)) / half[2]]
      const left = 1 - Math.abs(a / 0.94) ** 4 - Math.abs(b / 0.94) ** 4
      if (left > 0) most = Math.max(most, y + half[1] * 0.93 * left ** 0.25)
    }
    return most
  }

  /** Lays one down, and gives the height of its middle. On others it sinks a little into their hollows. */
  lay(u: number, v: number, half: readonly [number, number, number], turn: number, ground: number, on = false) {
    let y = ground + half[1] * 0.66
    if (on) {
      const tops = [[0, 0], [0.45, 0], [-0.45, 0], [0, 0.45], [0, -0.45]].map(([a, b]) => this.top(u + a * half[0], v + b * half[2])).filter(Number.isFinite)
      if (tops.length) y = Math.max(...tops) + half[1] * 0.86
    }
    this.blocks.push({ u, v, half, y, turn })
    return y
  }
}

/** The raked way from the right to the steps, as a curve: where its middle lies for each v. */
export const pathAt = (v: number) => -4.2 + 12.4 * smooth(7, 20, v) - 10.4 * smooth(20.5, 34, v) + 11 * smooth(36, 62, v)
const onPath = (u: number, v: number, wide: number) => v > 6 && v < 62 && Math.abs(u - pathAt(v)) < wide
const inHouse = (u: number, v: number, off: number) => u > LEFT - 4 - off && u < RIGHT + off && v > BACK - off && v < FRONT + off + (Math.abs(u + 4.6) < 7 + off ? 4.3 : 0)

/** Where somebody may stand and look, and the way from there to the house: nothing tall grows in it. */
export const LOOKS = { door: [-6.5, 43.5], upright: [-1, 30] } as const
/** Spots that somebody looks from close to the house, where no shrub may stand before the lens. */
const CLOSE = [{ u: -20, v: 5.2 }, { u: -8.5, v: 15.5 }, { u: 22.5, v: 12.5 }, { u: 6, v: -16 }, { u: -1, v: 30 }, { u: -1, v: 25 }, { u: 3.6, v: 4.5 }, { u: -9.8, v: 8 }]
const inSight = (u: number, v: number, aside: number) => {
  const [a, b] = LOOKS.door
  return Math.hypot(u - a, v - b) < 10 + aside || (v > 4 && v < b && Math.abs(u - a) < aside + 1.2 && v > 20) || Math.hypot(u - LOOKS.upright[0], v - LOOKS.upright[1]) < 7 + aside
    || (v > VISITOR.v - 1 && v < b && Math.abs(u - a - (VISITOR.u - a) * (b - v) / (b - VISITOR.v)) < aside + 1)
}

/** Where a hand that turns the camera behind the house leaves it, near and far off: no heap stands there. */
const BEHIND = [126, 171, 216].flatMap((turn) => [30, 38].map((far) => ({ u: Math.sin(turn * Math.PI / 180) * far, v: Math.cos(turn * Math.PI / 180) * far })))

const granite = { finish: 'granite', casts: true, receives: true } as const

function stones({ to, at }: Work, { share }: Plenty) {
  const heap = new Heap()
  for (const { at: [u, v], half, on, turn = 0, lean, seed, square } of STONES) {
    const size = Math.max(...half)
    const fine = share >= 1 ? (size > 2.5 ? 14 : size > 1 ? 9 : 6) : size > 2.5 ? 7 : size > 1 ? 4 : 3
    strew(to, `stone ${seed}`, () => boulder(seed, fine, { square, cuts: size > 2.5 ? 7 : 5, grooves: size > 2.5 ? 2 : 1 }), [{ at: [u, heap.lay(u, v, half, turn, at(u, v), on), v], size: half, turn, lean }], { ...granite, name: 'own stones' })
  }
}

/** The piles of the hill, chosen for the skyline that they make over the roof: a broken mass behind the right of the house with a tower that stands apart, a long low back to the left, and a gully of sand between them. */
const HILL: readonly Crag[] = [
  // the one that the house runs into
  { at: [20.6, -9.4], wide: 23, deep: 8.6, high: 11.4, turn: 0.08, skyline: [0.5, 0.86, 1, 0.66, 0.42], seed: 31, near: 2, bare: true },
  // the great mass, and the tower at its left
  { at: [25, -64], wide: 52, deep: 27, high: 23, turn: 0.14, skyline: [0.5, 0.94, 1, 0.8, 0.86, 0.62, 0.4, 0.26], seed: 7, near: 1 },
  { at: [-2, -76], wide: 13, deep: 12, high: 24, turn: 0.1, skyline: [0.72, 1], seed: 19, near: 1 },
  // the long back at the left, and what stands before it
  { at: [-57, -56], wide: 46, deep: 22, high: 14.5, turn: -0.12, skyline: [0.34, 0.66, 0.86, 1, 0.82, 0.5, 0.28], seed: 43, near: 1 },
  { at: [-27, -34], wide: 15, deep: 9, high: 7.5, turn: 0.2, skyline: [0.62, 1, 0.5], seed: 58, near: 1 },
  { at: [74, -52], wide: 40, deep: 20, high: 15, turn: 0.2, skyline: [0.44, 0.8, 1, 0.72, 0.5, 0.3], seed: 23, near: 1 },
  // a few low ones that break through the sand of the gully
  { at: [-27, -72], wide: 15, deep: 6, high: 4.2, turn: -0.1, skyline: [0.6, 1, 0.45], seed: 61, near: 0 },
  { at: [-44, -96], wide: 19, deep: 7, high: 5.4, turn: 0.25, skyline: [0.5, 0.8, 1, 0.5], seed: 64, near: 0 },
  // and on the ridge, where only an outline is left of them
  { at: [-34, -128], wide: 44, deep: 20, high: 15, turn: 0.1, skyline: [0.3, 0.55, 0.9, 1, 0.74, 0.4], seed: 67, near: 0 },
  { at: [-112, -96], wide: 54, deep: 22, high: 19, turn: -0.2, skyline: [0.5, 0.86, 1, 0.8, 0.5, 0.3], seed: 71, near: 0 },
  { at: [62, -142], wide: 60, deep: 24, high: 20, turn: 0.15, skyline: [0.3, 0.56, 0.8, 1, 0.7, 0.4], seed: 73, near: 0 },
  { at: [136, -84], wide: 50, deep: 24, high: 20, turn: 0.3, skyline: [0.5, 0.84, 1, 0.6, 0.34], seed: 79, near: 0 },
]
/** Out before the house, where nobody looks but the glass. */
const BEFORE: readonly Crag[] = [
  { at: [-66, 74], wide: 20, deep: 10, high: 7, turn: 0.3, skyline: [0.6, 1, 0.5], seed: 83, near: 0 }, { at: [49, 92], wide: 24, deep: 10, high: 8, turn: -0.2, skyline: [0.5, 1, 0.7], seed: 89, near: 0 },
  { at: [-26, 108], wide: 16, deep: 8, high: 5.5, turn: 0.1, skyline: [0.7, 1], seed: 97, near: 0 }, { at: [88, 66], wide: 18, deep: 9, high: 7.5, turn: 0.4, skyline: [1, 0.6], seed: 101, near: 0 },
]

function hill({ to, at, detail }: Work) {
  for (const [those, name] of [[HILL, 'own hill'], [BEFORE, 'far stones']] as const) for (const crag of those) {
    const mould = new Mould()
    heapOf(blocksOf(crag, at, detail), mould, crag.seed)
    to.add(mould.build(), { ...granite, name: `${name} ${crag.seed}`, frame: 'building' })
  }
}
/** Whether a pile of the hill stands there, or so close by that nothing should grow. */
const inHill = (u: number, v: number, off: number) => [...HILL, ...BEFORE].some(({ at: [p, q], wide, deep, turn = 0.1 }) => {
  const [a, b, c, s] = [u - p, v - q, Math.cos(turn), Math.sin(turn)]
  return Math.abs(a * c - b * s) < wide / 2 + off && Math.abs(a * s + b * c) < deep / 2 + off
})

/** Stones of no importance, in families about the house. */
function scree({ to, at }: Work, { share }: Plenty) {
  const random = chance(77)
  const kinds = 6
  const near = Array.from({ length: kinds }, (): Lie[] => [])
  const tone = () => new Color().setHSL(0.07 + random() * 0.025, 0.06 + random() * 0.14, 0.5).multiplyScalar(1.6 + random() * 0.5)
  const some = () => Math.floor(random() * kinds)
  // in families: a large one and those that broke off it
  for (let i = 0; i < 60 * Math.max(0.5, share); i++) {
    const [a, d] = [random() * 6.28, 11 + random() ** 0.8 * 58]
    const [u, v] = [Math.sin(a) * d * 1.25, Math.cos(a) * d + 6]
    const big = 0.16 + random() ** 3 * 0.85
    for (let n = 0; n < 2 + random() * 4; n++) {
      const [p, q, r] = [u + (random() - 0.5) * big * 6, v + (random() - 0.5) * big * 6, big * (n ? 0.2 + random() * 0.45 : 1)]
      if (inHouse(p, q, 1.2) || onPath(p, q, 0.9 + r) || (r > 0.4 && inSight(p, q, r))) continue
      near[some()].push({ at: [p, at(p, q) + r * 0.34, q], size: [r * (0.95 + random() * 0.5), r * (0.55 + random() * 0.38), r * (0.8 + random() * 0.4)], turn: random() * 6.28, lean: [(random() - 0.5) * 0.4, (random() - 0.5) * 0.4], colour: tone() })
    }
  }
  near.forEach((lies, i) => strew(to, `small stone ${i}`, () => boulder(200 + i, share >= 1 ? 3 : 2, { rough: 0.05, square: 4, grooves: 0 }), lies, { ...granite, name: 'small stones' }))
}

/** And those that stand where the glass shows them to whoever arrives, beside or behind them: u, v and height. */
const GLASSED = [{ u: 16.6, v: 27.5, high: 5.6 }, { u: 23.4, v: 25, high: 4.4 }, { u: 19.3, v: 61, high: 6.8 }, { u: 47, v: 69, high: 7.6 }, { u: -18.5, v: 55, high: 7 }, { u: -27.5, v: 37, high: 4.8 }, { u: 37.5, v: 42, high: 6.2 }, { u: 8.5, v: 74, high: 5.4 }, { u: 44, v: 94, high: 8 }, { u: -34, v: 78, high: 6.6 }]

/** Joshua trees that were chosen: where, which, how high it was grown, and how it is turned. */
const TREES = [
  { at: [10.4, 16], high: 7.6, seed: 11, turn: 0.4 }, { at: [-18.6, 9.6], high: 5.4, seed: 23, turn: 1.9 }, { at: [-25.6, -7.6], high: 8.4, seed: 37, turn: 2.6 },
] as const

function growing(work: Work, plenty: Plenty) {
  const { to, at } = work
  const { near, usual, far, share } = plenty
  const random = chance(1789)
  const about = { finish: 'growth', casts: true, receives: true } as const
  strew(to, 'fallen joshua', () => fallen(near), [{ at: [0.9, at(0.9, 20.6) + 0.02, 20.6], size: [1.15, 1.1, 1.15], turn: 0.42 }], { ...about, name: 'fallen joshua' })
  strew(to, 'pot yucca', () => yucca(77, near), POTS.map(({ u, v, y, r }) => ({ at: [u, y + r * 1.1, v], size: [r * 1.9, r * 2.4, r * 1.9], turn: u })), { ...about, name: 'pot yucca' })
  for (const { at: [u, v], high, seed, turn } of TREES) strew(to, `joshua ${seed}`, () => joshua(seed, near, { high, forks: share >= 1 ? 4 : 3 }), [{ at: [u, at(u, v), v], size: [1, 1, 1], turn }], { ...about, name: 'joshua near' })

  // the wood: none as another, far apart, as each keeps the rain of its own ground
  const spots: { u: number; v: number; high: number }[] = TREES.map(({ at: [u, v], high }) => ({ u, v, high }))
  const wood: Lie[][][] = [0, 1].map(() => Array.from({ length: 5 }, () => []))
  for (let i = 0; i < 900 && spots.length < 3 + 58 * share ** 0.8; i++) {
    const [a, d] = [random() * 6.28, 17 + random() * 150]
    const chosen = GLASSED[i]
    const { u, v, high } = chosen ?? { u: Math.sin(a) * d * 1.1, v: Math.cos(a) * d, high: 3 + random() ** 1.3 * 5 }
    if (inHouse(u, v, 5) || inHill(u, v, 2) || onPath(u, v, 3) || (!chosen && inSight(u, v, 4)) || (u > 8 && u < 32 && v < 0 && v > -18)) continue
    if (spots.some((each) => Math.hypot(each.u - u, each.v - v) < (chosen ? 4 : 9 + d / 30))) continue
    spots.push({ u, v, high })
    const k = high / 6
    wood[(chosen ? Math.hypot(u, v) < 64 : d < 62) ? 0 : 1][spots.length % 5].push({ at: [u, at(u, v), v], size: [k, k * (0.9 + random() * 0.2), k], turn: random() * 6.28, colour: new Color().setScalar(0.86 + random() * 0.26) })
  }
  wood.forEach((those, far_) => those.forEach((lies, i) => strew(to, `joshua wood ${i} ${far_ ? far : usual}`, () => joshua(100 + i * 7, far_ ? far : usual, { high: 6, forks: 3 }), lies, { ...about, name: 'joshua wood' })))

  // and what lies low: three parts of ten of the ground, no more
  const kinds = [
    { name: 'creosote', make: creosote, many: 175, size: [0.8, 1.5], colour: () => new Color().setScalar(0.85 + random() * 0.3) },
    { name: 'buckwheat', make: tuftOf, many: 330, size: [0.3, 0.55], colour: () => new Color(['#a86a3f', '#96683c', '#b88f5a'][Math.floor(random() * 3)]).multiplyScalar(1.1) },
    { name: 'dry grass', make: tuftOf, many: 300, size: [0.28, 0.5], colour: () => new Color(['#d9c08a', '#cdb07c', '#bda676'][Math.floor(random() * 3)]).multiplyScalar(1.15) },
    { name: 'hill creosote', make: creosote, many: 210, size: [1, 1.9], hill: true, colour: () => new Color().setScalar(0.8 + random() * 0.3) },
    { name: 'yucca', make: yucca, many: 46, size: [0.9, 1.7], colour: () => new Color().setScalar(0.85 + random() * 0.3) },
    { name: 'cholla', make: cholla, many: 15, size: [0.9, 1.5], colour: () => new Color().setScalar(0.9 + random() * 0.2) },
  ] as const
  for (const { name, make, many, size: [least, most], colour, ...more } of kinds) {
    const hill = 'hill' in more
    const rings: Lie[][] = [[], [], []]
    if (name === 'dry grass') for (const [u, v, k] of [[-2.3, 25.1, 0.42], [-2.7, 24.2, 0.5], [0.6, 24.3, 0.36]] as const) rings[0].push({ at: [u, at(u, v) + 0.04, v], size: [k, k, k], turn: u, colour: colour() })
    if (name === 'dry grass' || name === 'buckwheat') for (let i = 0; i < 9; i++) {
      const [u, v, k] = [-15 + ((i * 0.618) % 1) * 21, 27 + ((i * 0.41 + (name === 'buckwheat' ? 0.2 : 0)) % 1) * 9, least + random() * (most - least)]
      if (!onPath(u, v, 1.1)) rings[0].push({ at: [u, at(u, v) + 0.04, v], size: [k, k, k], turn: random() * 6.28, colour: colour() })
    }
    for (let i = 0; i < many * share; i++) {
      const [a, d] = [random() * 6.28, 6 + random() ** 1.15 * (share < 0.3 ? 46 : 92)]
      const [u, v] = hill ? [(random() - 0.5) * (120 + d * 2), -14 - random() ** 0.8 * 150] : [Math.sin(a) * d * 1.3, Math.cos(a) * d + 8]
      const k = least + random() * (most - least)
      if (inHouse(u, v, 0.7) || inHill(u, v, 0.3) || onPath(u, v, 1 + k * 0.4) || Math.hypot(u - LOOKS.door[0], v - LOOKS.door[1]) < (k > 0.6 ? 12 : 4) || (k > 0.6 && (CLOSE.some((each) => Math.hypot(each.u - u, each.v - v) < 5.4) || BEHIND.some((each) => Math.hypot(each.u - u, each.v - v) < 6))) || Math.hypot(u - VISITOR.u, v - VISITOR.v) < 1 || (k > 0.5 && v > VISITOR.v - 2 && inSight(u, v, 0.9)) || STONES.some(({ at: [p, q], half }) => Math.hypot(p - u, q - v) < Math.max(half[0], half[2]) * 0.9)) continue
      rings[hill ? 2 : v > 2 && d < 34 ? 0 : d < 60 ? 1 : 2].push({ at: [u, at(u, v) + 0.04, v], size: [k * (0.85 + random() * 0.3), k, k * (0.85 + random() * 0.3)], turn: random() * 6.28, colour: colour() })
    }
    rings.forEach((lies, ring) => {
      const fine = [near, usual, far][ring]
      for (const half of [0, 1]) strew(to, `${name} ${fine} ${half}`, () => make(40 + half * 9, fine), lies.filter((_, i) => i % 2 === half), { ...about, casts: ring < 2, name: `brush ${name}` })
    })
  }
}

/** Ground that our own sand lies on. */
export const SAND = { at: [-3, 15], reach: 66 } as const

/** A skin of sand over the land as it lies, heaped a little round whatever stands in it, and dark where no sky reaches. */
function floor({ to, at }: Work, { grid }: Plenty) {
  const { at: [mu, mv], reach } = SAND
  const n = Math.ceil(reach / grid) * 2
  const [position, normal, color, rim, index]: number[][] = [[], [], [], [], []]
  const lie = (u: number, v: number) => {
    let y = at(u, v) + 0.055 + 0.03 * Math.sin(u * 0.9 + Math.sin(v * 0.7)) * Math.sin(v * 1.1 + 1)
    for (const { at: [p, q], half, on } of STONES) if (!on) y += 0.16 * smooth(1.7, 1, Math.hypot((u - p) / half[0], (v - q) / half[2]))
    return onPath(u, v, 1.1) ? at(u, v) + 0.05 : y
  }
  const [sun, tone, path] = [new Color('#d3b18a'), new Color(), new Color('#dcc3a0')]
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
    const [u, v] = [mu + (i - n / 2) * grid, mv + (j - n / 2) * grid]
    const e = 0.3
    position.push(u, lie(u, v), v)
    const face = new Vector3(lie(u - e, v) - lie(u + e, v), 2 * e, lie(u, v - e) - lie(u, v + e)).normalize()
    normal.push(face.x, face.y, face.z)
    let sky = 1
    for (const { at: [p, q], half, on } of STONES) if (!on) sky *= 1 - 0.5 * smooth(1.75, 0.9, Math.hypot((u - p) / half[0], (v - q) / half[2]))
    // little light finds its way under the house
    const into = Math.min(u - LEFT + 3, RIGHT - u, v - BACK, FRONT - v)
    sky *= 1 - 0.72 * smooth(-1.4, 1.3, into)
    tone.copy(sun).lerp(path, smooth(1.5, 0.5, Math.abs(u - pathAt(v))) * smooth(5, 8, v) * 0.7).multiplyScalar(sky)
    color.push(tone.r, tone.g, tone.b)
    const way = smooth(1.25, 0.55, Math.abs(u - pathAt(v))) * smooth(5.5, 8, v) * smooth(64, 56, v)
    rim.push(smooth(reach, reach * 0.72, Math.hypot(u - mu, v - mv)) + way)
    if (i < n && j < n) {
      const a = j * (n + 1) + i
      if (Math.hypot(u - mu, v - mv) < reach + grid * 1.5) index.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2)
    }
  }
  to.add(shapeOf({ position: values(position, 3), normal: values(normal, 3), color: values(color, 3), rim: values(rim, 1) }, index), { name: 'sand', frame: 'building', finish: 'sand', receives: true })
}

/** Small stones that somebody has laid along both sides of the path. */
function kerb({ to, at }: Work, { share }: Plenty) {
  const random = chance(5)
  const lies: Lie[] = []
  for (let v = 8.4; v < 52; v += 0.4 / Math.min(1, Math.max(0.5, share))) for (const side of [-1, 1]) {
    if (random() < 0.16) continue
    const r = 0.055 + random() ** 2 * 0.085
    const [p, q] = [pathAt(v) + side * (0.78 + random() * 0.14), v + random() * 0.2]
    lies.push({ at: [p, at(p, q) + 0.06 + r * 0.25, q], size: [r * (0.9 + random() * 0.5), r * (0.6 + random() * 0.3), r * (0.8 + random() * 0.3)], turn: random() * 6.28, colour: new Color().setScalar(1 + random() * 0.35) })
  }
  strew(to, 'pebble', () => boulder(401, 2, { cuts: 3, rough: 0.1 }), lies, { ...granite, name: 'small stones of the path' })
}

export function land(work: Work) {
  const plenty = plentyOf(work)
  floor(work, plenty)
  stones(work, plenty)
  kerb(work, plenty)
  hill(work)
  scree(work, plenty)
  growing(work, plenty)
}
