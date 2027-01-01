import { Color, ConeGeometry, CylinderGeometry, Quaternion, Vector3 } from 'three'
import { smooth } from '../../kit/noise'
import { BARK, BOUGH, COLUMNS, LOOSE, MANY, ROWS, SPRAY, THICK } from '../../kit/plants/leafSheet'
import { Plant } from '../../kit/plants/Plant'
import { chance } from '../../kit/random'
import type { Shape } from '../../kit/shape'
import type { Stand } from '../../kit/parts'
import type { Work } from '../kind'
import { floorAt } from './land'
import { BACK, HALF, LAKE, PORCH, shore } from './measures'
import { onPath } from './shore'

/** The woods: Douglas fir, ponderosa pine on its bare orange legs, larch in light green, and birches by the water. */
type Sort = 'fir' | 'pine' | 'larch' | 'birch'
export interface Tree { sort: Sort; u: number; v: number; high: number; wide: number; tint: Color; turn: number }
type Fine = 0 | 1 | 2 | 3
const TALL = 10

/** A plant whose stem leans and bends, and all that grows on it with it: so far at its top, in its own widths. */
class Leaning extends Plant {
  constructor(private readonly bend: number, private readonly wave = 0) { super() }
  private readonly moved = new Vector3()
  override corner(at: Vector3, ...rest: [Vector3, Color, number, number]) {
    const t = at.y / TALL
    super.corner(this.moved.set(at.x + this.bend * t * t + this.wave * Math.sin(t * 7), at.y, at.z + this.wave * Math.sin(t * 5 + 1)), ...rest)
  }

  /** A limb from one point to another, thinner at its end. */
  limb(from: Vector3, to: Vector3, foot: number, top: number, colour: Color, sides: number, steps = 1) {
    const long = from.distanceTo(to)
    const way = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), to.clone().sub(from).normalize())
    this.solid(new CylinderGeometry(top, foot, long, sides, steps, true).translate(0, long / 2, 0).applyQuaternion(way).translate(...from.toArray()), BARK, () => colour, undefined, 0.5)
  }
}

/** A ponderosa pine, a unit high and wide: a tall bare trunk, limbs that show, and at their ends flat tufts of needles, storey over storey with the sky between. */
export function ponderosa(fine: Fine, sort = 0): Shape {
  const plant = new Leaning(sort ? -0.42 : 0.3, 0.05)
  const random = chance(330 + fine + sort * 17)
  const [dark, light, bark] = [new Color('#22341d'), new Color('#7d9150'), new Color('#a5764f')]
  const [many, each, size] = ([[8, 2, 1.25], [11, 3, 1], [15, 5, 0.78], [23, 7, 0.6]] as const)[fine]
  const [middle, N, at, face, tone] = [new Vector3(), new Vector3(), new Vector3(), new Vector3(), new Color()]
  for (let i = 0; i < many; i++) {
    const t = (i + random() * 0.8) / many
    const a = i * 2.39996 + random() * 0.9 + sort
    // broadest a third of the way up its crown, with a limb left out here and there
    const reach = (0.96 * Math.sin(Math.PI * (0.2 + t * 0.72)) ** 0.8 + 0.06) * (0.62 + random() * 0.46)
    const y = 4.7 + t * 4.9 + (random() - 0.5) * 0.3
    middle.set(Math.sin(a) * reach, y, Math.cos(a) * reach)
    if (fine && t < 0.9) plant.limb(new Vector3(0, y - 0.35 - reach * 0.25, 0), middle, 0.026, 0.01, bark, fine > 2 ? 4 : 3)
    for (const [out, k] of fine > 1 && reach > 0.5 ? [[0, 1], [-0.42, 0.5]] : [[0, 1]]) for (let j = 0; j < each * k; j++) {
      const [b, r] = [j * 2.39996 + i, Math.sqrt((j + 0.5) / each) * 0.34]
      const up = 0.11 * (1 - (r / 0.34) ** 2) + (random() - 0.5) * 0.12
      at.set(middle.x * (1 + out) + Math.sin(b) * r, y + up + out * 0.15, middle.z * (1 + out) + Math.cos(b) * r)
      N.set(Math.sin(b) * r * 1.7 + Math.sin(a) * 0.35, 0.3 + up * 4, Math.cos(b) * r * 1.7 + Math.cos(a) * 0.35).normalize()
      face.set(random() - 0.5, 0.55 + random() * 0.5, random() - 0.5).addScaledVector(N, 0.5)
      tone.copy(dark).lerp(light, Math.min(1, Math.max(0, 0.3 + up * 3.2 + t * 0.22 + (random() - 0.5) * 0.35)))
      const w = size * (0.75 + random() * 0.5)
      plant.spray(at, face, N, w, w * 0.8, random() * 6.3, fine > 1 ? SPRAY : MANY, tone)
    }
  }
  plant.limb(new Vector3(), new Vector3(0, 9.3, 0), 0.105, 0.02, bark, fine > 2 ? 9 : fine ? 5 : 3, fine > 1 ? 5 : 2)
  // dead stubs under the crown
  if (fine > 1) for (let i = 0; i < 6; i++) {
    const [a, y] = [i * 2.1, 3 + i * 0.32]
    plant.limb(new Vector3(0, y, 0), new Vector3(Math.sin(a) * 0.34, y + 0.06, Math.cos(a) * 0.34), 0.014, 0.004, new Color('#7d6a5a'), 3)
  }
  return plant.build(TALL)
}

/** A Douglas fir, a unit high and wide: whorls of boughs that hang and turn up at their tips, uneven and with gaps, about a stem that shows between them. */
export function douglas(fine: Fine, sort = 0): Shape {
  const plant = new Leaning(sort ? 0.16 : -0.1)
  const random = chance(1827 + fine + sort * 31)
  const [dark, light] = [new Color('#2b4429'), new Color('#6f9a55')]
  const [rows, round] = ([[8, 5], [12, 6], [15, 6], [21, 8]] as const)[fine]
  const reach = (t: number) => 0.98 * (1 - t) ** 0.78 + 0.04
  const [at, N] = [new Vector3(), new Vector3()]
  const whole = fine > 1
  if (!whole) plant.solid(new ConeGeometry(0.15, 7.8, 5, 1, true).translate(0, 5.3, 0), THICK, () => dark.clone().lerp(light, 0.22))
  for (let j = 0; j < rows; j++) {
    const lift = random() * 0.5
    for (let i = 0; i < round; i++) {
      const t = Math.min(1, (j + lift + random() * 0.35) / (rows - 0.3))
      const a = (i + j * 0.5 + random() * 0.6) / round * Math.PI * 2
      // one side grows better than the other, now here and now there
      const full = 0.84 + 0.2 * Math.sin(a + t * 9 + sort * 2)
      if (whole && random() < 0.09) continue
      const inner = (i + j) % 3 === 0
      const long = reach(t) * full * (inner ? 0.55 + random() * 0.15 : 0.78 + random() * 0.4)
      const [dx, dz] = [Math.sin(a), Math.cos(a)]
      const root = 1.1 + t * 8.35
      const fall = long * (0.86 - t * 0.35) * (0.75 + random() * 0.5)
      const wide = Math.max(0.24, long * (fine > 2 ? 0.92 : fine > 1 ? 1.2 : fine ? 1.35 : 1.6))
      const tone = dark.clone().lerp(light, inner ? 0.12 : Math.min(1, 0.22 + random() * 0.5 + t * 0.25))
      N.set(dx * 0.8, 0.6, dz * 0.8).normalize()
      // in two pieces, the outer one nearly level
      const line = whole ? [[0, 0], [0.6, 0.82], [1.08, 1]] : [[0, 0], [1.08, 1]]
      for (let k = 1; k < line.length; k++) for (const [p, q] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) {
        const [r, down] = line[k - 1 + q]
        at.set(dx * r * long + dz * p * wide / 2, root + 0.14 - down * fall - Math.abs(p) * 0.06, dz * r * long - dx * p * wide / 2)
        plant.corner(at, N, tone, (BOUGH % COLUMNS + (p > 0 ? 0.99 : 0.01)) / COLUMNS, 1 - (Math.floor(BOUGH / COLUMNS) + 0.99 - r / 1.08 * 0.98) / ROWS)
      }
    }
  }
  const bark = new Color('#5f4a3c')
  if (whole) plant.limb(new Vector3(), new Vector3(0, 9.9, 0), 0.085, 0.006, bark, fine > 2 ? 8 : 5, 3)
  else {
    plant.solid(new ConeGeometry(0.07, 1.4, 3, 1, true).translate(0, 9.3, 0), THICK, () => dark.clone().lerp(light, 0.35))
    if (fine) plant.limb(new Vector3(), new Vector3(0, 3.4, 0), 0.085, 0.05, bark, 5)
  }
  return plant.build(TALL)
}

/** What grows from one root on several stems, a unit high and wide: a white birch, or an old cherry on dark limbs. Its leaves hang in loose clouds at the ends of twigs. */
function manyStemmed(sort: 'birch' | 'cherry', whole: boolean): Shape {
  const plant = new Leaning(sort === 'birch' ? 0.2 : 0.05, 0.06)
  const random = chance(sort === 'birch' ? 77 : 91)
  const birch = sort === 'birch'
  const [dark, light, bark, twig] = (birch ? ['#4e6324', '#b9c763', '#efeade', '#8a7a68'] : ['#2f4519', '#8fa54d', '#87705f', '#75614f']).map((hex) => new Color(hex))
  const [N, at, face, tone] = [new Vector3(), new Vector3(), new Vector3(), new Color()]
  const stems = birch ? [[0.16, 0.1, 9.6], [-0.42, 0.2, 8.4], [0.3, -0.42, 7.6]] : [[0.5, 0.12, 7.4], [-0.52, 0.28, 7], [0.08, -0.56, 7.8], [0.02, 0.16, 8.8]]
  for (const [x, z, top] of stems) {
    const [foot, end] = [new Vector3(x * 0.12, birch ? 0 : 2.1, z * 0.12), new Vector3(x, top, z)]
    plant.limb(foot, end, birch ? 0.05 : 0.046, 0.01, bark, whole ? 6 : 4, 3)
    const many = whole ? 11 : 6
    for (let i = 0; i < many; i++) {
      const t = (birch ? 0.3 : 0.42) + (birch ? 0.74 : 0.66) * (i + random() * 0.6) / many
      const a = i * 2.39996 + random() + x * 9
      const out = (birch ? 0.5 * (1.08 - t) + 0.1 : 0.36 + random() * 0.14) * (0.7 + random() * 0.6)
      const root = foot.clone().lerp(end, Math.min(1, t))
      const cloud = new Vector3(root.x + Math.sin(a) * out, root.y + (birch ? 0.5 : 0.35), root.z + Math.cos(a) * out)
      if (whole) plant.limb(root, cloud, 0.014, 0.004, twig, 3)
      for (let j = 0, all = whole ? 9 : 5; j < all; j++) {
        const [b, r] = [j * 2.39996, Math.sqrt((j + 0.5) / all) * (birch ? 0.2 : 0.27)]
        const up = (random() - (birch ? 0.72 : 0.5)) * (birch ? 1.5 : 1.1)
        at.set(cloud.x + Math.sin(b) * r, cloud.y + up, cloud.z + Math.cos(b) * r)
        N.set(Math.sin(b) * r * 2 + Math.sin(a) * 0.5, 0.45 + up * 0.5, Math.cos(b) * r * 2 + Math.cos(a) * 0.5).normalize()
        face.set(random() - 0.5, random() * 0.7, random() - 0.5).addScaledVector(N, 0.6)
        tone.copy(dark).lerp(light, Math.min(1, Math.max(0, 0.38 + up * 0.28 + t * 0.2 + (random() - 0.5) * 0.4)))
        const w = (birch ? 0.3 : 0.36) * (whole ? 1 : 1.45) * (0.75 + random() * 0.5)
        plant.spray(at, face, N, w, w * (birch ? 2.1 : 1.7), (random() - 0.5) * (birch ? 1 : 6), j % 2 ? LOOSE : SPRAY, tone)
      }
    }
  }
  if (!birch) plant.limb(new Vector3(), new Vector3(0, 2.3, 0), 0.085, 0.062, bark, 7)
  return plant.build(TALL)
}

/** What may not stand on a spot: the yard, the way down, the beach, and the open view from the porch and from the lake to the cabin. */
function open(u: number, v: number) {
  if (v > shore(u) - 6.5 || onPath(u, v, 3.4)) return true
  if (u > -34 && u < 27 && v < -28 && v > -86) return true // the orchard
  if (Math.abs(u) < HALF + 3.6 && v > BACK - 3.4 && v < PORCH + 3) return true
  return v > -1 && u > -13 - v * 0.35 && u < 12 + v * 0.55
}

/** The tall ones about the cabin, set by hand: a few behind it, and more on both sides as a gate that stands back. */
const CHOSEN: [Sort, number, number, number][] = [
  ['pine', -11.6, -4.6, 26], ['fir', -15.8, -1.2, 21], ['fir', -8.4, -9.4, 15], ['pine', 1.8, -13.4, 27], ['fir', 5.2, -9.4, 13], ['pine', 9.8, -7.6, 29], ['fir', 13.4, -4.2, 24], ['larch', -19, -9, 20], ['fir', -2.6, -10.8, 12.5],
  ['larch', 12.2, -12.4, 23], ['fir', 17.2, -8.8, 27], ['pine', 18.2, 1.8, 26], ['fir', 22.6, -1.4, 22], ['fir', -25.6, 2.6, 22], ['pine', -31, -3, 29], ['fir', -35.5, 3.5, 27], ['larch', 22.8, -8.2, 25], ['fir', 26.4, 5.4, 20], ['pine', -37, 9, 26], ['birch', -20.6, 12, 8.5],
  ['birch', -22.6, 13.4, 7], ['birch', 22.6, 12.8, 8.5], ['birch', 25, 14.6, 7], ['fir', -31.6, 11, 17],
]
/** From the lake the woods between these directions stay low, in degrees from straight in, so that the mountain is seen over them. */
const [LAKEWARD, LEFT, RIGHT, LOW] = [{ u: 21.5, v: 65, eye: LAKE + 2.2 }, -37, -6, 7]
function highest(u: number, v: number, ground: number, wild: number): number {
  const [x, z] = [u - LAKEWARD.u, LAKEWARD.v - v]
  const a = Math.atan2(x, z) * 180 / Math.PI
  const within = smooth(LEFT - 4, LEFT + 5, a) * smooth(RIGHT + 4, RIGHT - 4, a)
  const over = Math.tan((LOW + 2.6 * wild + 16 * (1 - within)) * Math.PI / 180) * Math.hypot(x, z) + LAKEWARD.eye
  return over - ground
}

/** Every tree near enough to be one, from the cabin outwards. */
export function woods({ at, detail, whole }: Work): Tree[] {
  const random = chance(1881)
  const trees: Tree[] = []
  const put = (sort: Sort, u: number, v: number, high: number) => {
    const light = 0.85 + random() * 0.3
    const tint = { fir: [1, 1, 0.98], pine: [1, 1, 1], larch: [1.65, 1.5, 0.95], birch: [0.92, 1, 0.85] }[sort]
    trees.push({ sort, u, v, high, wide: high * ({ fir: 0.19, pine: 0.16, larch: 0.145, birch: 0.27 }[sort]) * (0.85 + random() * 0.3), tint: new Color(tint[0] * light, tint[1] * light, tint[2] * light), turn: random() * 6.3 })
  }
  for (const [sort, u, v, high] of CHOSEN) put(sort, u, v, high)
  const some = () => (random() < 0.52 ? 'fir' : random() < 0.66 ? 'pine' : 'larch')
  // ever thinner farther off, where the mountain's own woods take over
  const bands = [[24, 62, 5.6, 100], [62, 130, 6, 230], [130, 330, 8.5, 440], [330, 760, 15, 260]] as const
  const share = whole ? 1 : detail.shadows ? 0.55 : 0.22
  const cells = new Map<string, [number, number]>()
  for (const [from, to, apart, most] of bands) {
    let left = Math.round(most * share)
    for (let tries = most * 9; tries > 0 && left > 0; tries--) {
      const a = random() * Math.PI * 2
      const r = Math.sqrt(from ** 2 + random() * (to ** 2 - from ** 2))
      const [u, v] = [Math.sin(a) * r, Math.cos(a) * r]
      if (v > 20 || open(u, v) || at(u, v) < LAKE + 1.1) continue
      const key = `${Math.round(u / apart)} ${Math.round(v / apart)}`
      if (cells.has(key) || trees.some((tree, i) => i < 24 && Math.hypot(tree.u - u, tree.v - v) < 4.5)) continue
      cells.set(key, [u, v])
      const high = Math.min(15 + random() * 14 + 4 * smooth(20, 60, r), highest(u, v, at(u, v), random()))
      if (high < 3) continue
      put(some(), u, v, high)
      left--
    }
  }
  return trees
}

export function plantWoods({ to, at, plant, whole }: Work, trees: readonly Tree[]) {
  const far = ({ u, v }: Tree) => Math.hypot(u, v)
  const ringOf = (tree: Tree, i: number) => (i < (whole ? 24 : 8) ? 3 : far(tree) < 58 ? 2 : far(tree) < 140 ? 1 : 0)
  // the nearest to whoever arrives are drawn first, and hide what need not be worked out behind them
  const near = trees.map((tree, i) => ({ tree, ring: ringOf(tree, i), from: Math.hypot(tree.u - LAKEWARD.u, tree.v - LAKEWARD.v) })).sort((a, b) => a.from - b.from)
  const groves = new Map<string, Tree[]>()
  near.forEach(({ tree, ring }, i) => {
    // those by the water are seen in it
    const key = `${tree.sort} ${ring} ${ring > 1 ? i % 2 : 0} ${+(ring < 2 && shore(tree.u) - tree.v < 34)}`
    groves.set(key, [...(groves.get(key) ?? []), tree])
  })
  for (const [key, some] of groves) {
    const [sort, ring, kind, wet] = key.split(' ').map((each, i) => (i ? Number(each) : each)) as [Sort, Fine, 0 | 1, 0 | 1]
    const fine = ring === 3 ? 3 : ring === 2 ? (whole ? 2 : 1) : ring === 1 && whole ? 1 : 0
    const stands = some.map(({ u, v, high, wide, tint, turn }): Stand => ({ at: [u, floorAt(u, v, at(u, v)) - 0.15, v], turn, size: [wide, high, wide], colour: tint }))
    const [name, grow] = sort === 'birch' ? ['birch', () => manyStemmed('birch', whole)] as const : sort === 'pine' ? ['ponderosa', ponderosa] as const : ['douglas', douglas] as const
    to.crowd(to.shape(`${name} ${fine} ${kind}`, () => grow(fine, kind)), stands, { name: `own trees ${sort}${ring}${wet ? ' by the water' : ''}`, frame: 'building', finish: 'leaves', casts: ring > 0, receives: ring > 0, wood: ring < 2, unmirrored: ring < 2 && !wet, ...(!ring && { spare: 'wood' }) })
  }
  // the orchard behind, in rows that have seen better days
  const random = chance(1893)
  const rows = Array.from({ length: 63 }, (_, i): [number, number] => [-30 + (i % 9) * 6.6 + random() * 1.2, -31 - Math.floor(i / 9) * 8.4 - random() * 1.4])
  const old = rows.filter(([u, v]) => random() > 0.14 && !trees.some((tree) => Math.hypot(tree.u - u, tree.v - v) < 3)).map(([u, v], i) => ({ at: [u, v] as [number, number], high: 3.3 + random() * 1.5, wide: 1.9 + random() * 0.5, tint: new Color(0.95, 1.05, 0.8), turn: i * 2.1 }))
  if (!whole) to.unmirrored(() => plant('broad', old, 0))
  else to.crowd(to.shape('cherry plain', () => manyStemmed('cherry', false)), old.map(({ at: [u, v], high, wide, tint, turn }): Stand => ({ at: [u, floorAt(u, v, at(u, v)) - 0.1, v], turn, size: [wide, high, wide], colour: tint })), { name: 'own trees orchard0', frame: 'building', finish: 'leaves', unmirrored: true })
  // an old cherry from the orchards of this shore
  to.crowd(to.shape('cherry', () => manyStemmed('cherry', whole)), [{ at: [-9.2, floorAt(-9.2, 3.4, 0) - 0.1, 3.4], size: [2.9, 5.4, 2.9], colour: new Color(1, 1, 1) }], { name: 'own trees cherry', frame: 'building', finish: 'leaves', casts: true, receives: true })
}
