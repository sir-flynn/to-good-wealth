import { Color, ConeGeometry, CylinderGeometry, Vector3 } from 'three'
import { chance, type Random } from '../random'
import type { Shape } from '../shape'
import { crown, type Finesse, laurel, leaves, type Lobe, type Tree } from './crowns'
import { BARK, BOUGH, COLUMNS, FIR, LOOSE, MANY, MAPLE, OVAL, ROWS, SPRAY } from './leafSheet'
import { Plant } from './Plant'

/**
 * Every tree and shrub a place can ask for. `broad`, `fir`, `bush` and `laurel` are those of Gleneagles; `spruce` is a tall fir with a bare
 * foot, `palm` a coconut that leans, `date` an upright palm with a thick stem, `umbrella` the stone pine of Italy, `magnolia` a broad
 * evergreen clothed to the grass, `cedar` a blue cedar whose boughs lie in wide flat storeys, `maple` a small one as red as copper.
 */
export type Kind = Tree | 'laurel' | 'spruce' | 'palm' | 'date' | 'cypress' | 'olive' | 'umbrella' | 'acacia' | 'birch' | 'poplar' | 'magnolia' | 'cedar' | 'maple'

/** How wide each grows for its height, from its stem to the edge of its crown, and how high at most, in metres. */
export const NATURE: Record<Kind, { wide: number; most: number }> = {
  broad: { wide: 0.36, most: 32 }, fir: { wide: 0.21, most: 45 }, bush: { wide: 0.6, most: 4 }, laurel: { wide: 0.5, most: 7 },
  spruce: { wide: 0.13, most: 75 }, palm: { wide: 0.3, most: 22 }, date: { wide: 0.3, most: 17 }, cypress: { wide: 0.09, most: 22 }, olive: { wide: 0.46, most: 8 },
  umbrella: { wide: 0.44, most: 20 }, acacia: { wide: 0.72, most: 11 }, birch: { wide: 0.24, most: 22 }, poplar: { wide: 0.12, most: 30 }, magnolia: { wide: 0.4, most: 18 }, cedar: { wide: 0.46, most: 30 }, maple: { wide: 0.48, most: 12 },
}

interface Grown { lobes: readonly Lobe[]; tall: number; dark: string; light: string; stem: { foot: number; top: number; high: number; colour: string; lean?: number }; /** Sprays from the plainest to the finest, and how large the finest are. */ sprays: readonly [number, number, number, number]; size: number; cells: readonly number[]; whole: Lobe; /** How large the dark core is, where it is not as the others'. */ inner?: number }

/** Those that are lobes of leaves on a stem. Radii are of the crown, whose reach is 1. */
const GROWN: Partial<Record<Kind, Grown>> = {
  cypress: {
    lobes: [[0, 1.6, 0, 0.92, 1.5], [0.05, 4, 0, 1, 2.4], [-0.05, 6.8, 0, 0.8, 2.2], [0, 9.2, 0, 0.42, 1.7]], whole: [0, 5.4, 0, 0.95, 5.3], tall: 10.9,
    dark: '#121d0e', light: '#3f5428', stem: { foot: 0.2, top: 0.14, high: 0.6, colour: '#5d4c3c' }, sprays: [6, 12, 60, 230], size: 0.62, cells: [SPRAY],
  },
  poplar: {
    lobes: [[0, 2.6, 0, 0.8, 1.6], [0.1, 4.6, 0.05, 1, 2], [-0.1, 6.6, 0, 0.8, 1.7], [0, 8, 0, 0.42, 1.1]], whole: [0, 5, 0, 0.9, 4], tall: 9,
    dark: '#2c4015', light: '#8aa34a', stem: { foot: 0.22, top: 0.12, high: 2.2, colour: '#8b8272' }, sprays: [7, 14, 70, 260], size: 0.6, cells: [SPRAY, LOOSE],
  },
  birch: {
    lobes: [[0, 2.3, 0, 0.8, 0.8], [0.3, 3.1, 0.16, 0.66, 0.8], [-0.24, 3.4, -0.14, 0.62, 0.7], [0.04, 4, 0, 0.44, 0.66]], whole: [0, 3, 0, 0.85, 1.6], tall: 4.6,
    dark: '#47581d', light: '#b3bb58', stem: { foot: 0.085, top: 0.035, high: 3.2, colour: '#efeadd' }, sprays: [7, 13, 60, 240], size: 0.42, cells: [LOOSE],
  },
  olive: {
    lobes: [[0.1, 1.3, 0, 0.66, 0.5], [-0.46, 1.16, 0.2, 0.5, 0.42], [0.4, 1.06, -0.36, 0.48, 0.4], [-0.1, 1.1, -0.5, 0.42, 0.38], [0.1, 1.05, 0.52, 0.42, 0.36]], whole: [0, 1.2, 0, 0.9, 0.58], tall: 1.85,
    dark: '#414a35', light: '#a9b196', stem: { foot: 0.17, top: 0.09, high: 0.95, colour: '#8a7f6e', lean: 0.14 }, sprays: [8, 12, 56, 260], size: 0.34, cells: [LOOSE],
  },
  umbrella: {
    lobes: [[0, 2, 0, 0.72, 0.3], [0.5, 1.92, 0.16, 0.5, 0.25], [-0.46, 1.95, 0.24, 0.52, 0.26], [0.06, 1.9, -0.52, 0.48, 0.24], [-0.1, 1.9, 0.56, 0.42, 0.22]], whole: [0, 1.95, 0, 0.96, 0.32], tall: 2.3,
    dark: '#1d2f12', light: '#708b3c', stem: { foot: 0.075, top: 0.045, high: 1.85, colour: '#8f6446', lean: 0.08 }, sprays: [8, 13, 58, 250], size: 0.36, cells: [SPRAY],
  },
  acacia: {
    lobes: [[0, 1.24, 0, 0.66, 0.12], [0.5, 1.12, 0.2, 0.5, 0.1], [-0.5, 1.16, -0.1, 0.5, 0.1], [0.1, 1.06, -0.56, 0.42, 0.09], [-0.16, 1.08, 0.54, 0.44, 0.09]], whole: [0, 1.18, 0, 0.98, 0.13], tall: 1.39,
    dark: '#39431a', light: '#9da659', stem: { foot: 0.055, top: 0.03, high: 1.1, colour: '#6f5a44', lean: 0.1 }, sprays: [8, 12, 50, 220], size: 0.34, cells: [LOOSE],
  },
  magnolia: {
    lobes: [[0, 0.46, 0, 0.9, 0.62], [0.36, 1.1, 0.2, 0.62, 0.56], [-0.36, 1.2, -0.16, 0.6, 0.56], [0.04, 1.75, 0, 0.5, 0.6], [-0.1, 0.56, 0.42, 0.58, 0.56], [0.1, 0.6, -0.44, 0.56, 0.56]], whole: [0, 1.1, 0, 0.92, 1.24], tall: 2.38,
    dark: '#21391a', light: '#4c7433', stem: { foot: 0.08, top: 0.05, high: 0.7, colour: '#6d6353' }, sprays: [8, 13, 130, 640], size: 0.32, cells: [OVAL], inner: 0.68,
  },
  maple: {
    lobes: [[0, 1.22, 0, 0.8, 0.56], [0.42, 1.02, 0.2, 0.52, 0.44], [-0.4, 1.06, -0.24, 0.52, 0.44], [0.04, 1.56, 0.04, 0.5, 0.4], [-0.16, 1, 0.48, 0.46, 0.4]], whole: [0, 1.2, 0, 0.94, 0.72], tall: 1.96,
    dark: '#43201a', light: '#98512f', stem: { foot: 0.07, top: 0.04, high: 0.8, colour: '#6b5a4c' }, sprays: [8, 13, 90, 300], size: 0.34, cells: [MAPLE, MAPLE, LOOSE],
  },
}

const colour = (hex: string) => new Color(hex)
const at = { sketch: 0, 0: 1, 1: 2, 2: 3 } as const
const LETTERS = 31

function lobed(plant: Plant, random: Random, { lobes, whole, tall, dark, light, stem, sprays, size, cells, inner = 0.78 }: Grown, finesse: Finesse): Shape {
  const n = at[finesse]
  const far = n < 2
  leaves(plant, random, far ? [whole] : lobes, sprays[n], size * [2.6, 2.1, 1.45, 1][n], n < 3 ? [MANY] : cells, dark, light, tall, { inner: far ? 0.84 : n < 3 ? 0.8 : inner, core: n === 0 ? 'block' : n < 3 ? 0 : 1, few: n < 3, rough: n < 3 ? 0 : 0.24 })
  if (n) {
    const bole = new CylinderGeometry(stem.top, stem.foot, stem.high, n === 3 ? 7 : 5, 2, true).translate(0, stem.high / 2, 0)
    const { position } = bole.attributes
    for (let i = 0; i < position.count; i++) position.setX(i, position.getX(i) + Math.sin(position.getY(i) / stem.high * Math.PI) * (stem.lean ?? 0))
    bole.computeVertexNormals()
    plant.solid(bole, BARK, () => colour(stem.colour), undefined, 0.5)
  }
  return plant.build(tall)
}

const [V, N, OUT, SIDE] = Array.from({ length: 4 }, () => new Vector3())

/** One long leaf that hangs in an arch, from the head of the stem. */
function frond(plant: Plant, root: Vector3, turn: number, rise: number, long: number, wide: number, tone: Color, steps: number, cell: number = FIR) {
  const [dx, dz] = [Math.sin(turn), Math.cos(turn)]
  SIDE.set(dz, 0, -dx)
  const along = (t: number) => ({ out: long * (t - t * t * 0.18), up: long * (rise * t - (0.62 + rise * 0.5) * t * t) })
  for (let k = 0; k < steps; k++) {
    const [a, b] = [k / steps, (k + 1) / steps]
    for (const [side, t] of [[-1, a], [1, a], [1, b], [-1, a], [1, b], [-1, b]]) {
      const { out, up } = along(t)
      V.copy(root).addScaledVector(OUT.set(dx, 0, dz), out).addScaledVector(SIDE, side * wide / 2)
      V.y += up - Math.abs(side) * wide * 0.12
      N.set(dx * 0.5, 0.85, dz * 0.5).normalize()
      plant.corner(V, N, tone, (cell % COLUMNS + (side > 0 ? 0.99 : 0.01)) / COLUMNS, 1 - (Math.floor(cell / COLUMNS) + 0.99 - t * 0.98) / ROWS)
    }
  }
}

function palm(plant: Plant, random: Random, finesse: Finesse, upright: boolean): Shape {
  const n = at[finesse]
  const tall = upright ? 3.35 : 3.6
  const head = upright ? 2.7 : 3.1
  const lean = upright ? 0 : 0.34
  const [d, l] = [colour(upright ? '#33451f' : '#2b4a18'), colour(upright ? '#90a062' : '#94ab42')]
  const root = new Vector3(lean, head, 0)
  const rows = [[6], [9], [10, 7], [13, 11, 8]][n]
  rows.forEach((many, row) => {
    for (let i = 0; i < many; i++) {
      const rise = [0.32, 0.75, 1.25][row + (rows.length === 1 ? 1 : 0)] - (n === 3 && !row ? 0.35 : 0) + (random() - 0.5) * 0.2
      const tone = d.clone().lerp(l, 0.2 + row * 0.2 + random() * 0.45)
      frond(plant, root, (i + row * 0.5 + random() * 0.4) / many * 6.2832, rise, 1.02 - row * 0.12, n < 2 ? 0.5 : 0.34, tone, n === 3 ? 4 : n + 1)
    }
  })
  const [foot, top] = upright ? [0.13, 0.115] : [0.085, 0.05]
  const stem = new CylinderGeometry(top, foot, head, n === 3 ? 8 : n ? 5 : 3, n > 1 ? 4 : 1, true).translate(0, head / 2, 0)
  const { position } = stem.attributes
  for (let i = 0; i < position.count; i++) position.setX(i, position.getX(i) + Math.max(0, position.getY(i) / head) ** 1.7 * lean)
  stem.computeVertexNormals()
  plant.solid(stem, BARK, () => colour(upright ? '#8d7355' : '#9a8a72'), undefined, 0.5)
  return plant.build(tall)
}

/** A fir of the old forests: its lowest boughs high above the ground, and very tall. */
function spruce(plant: Plant, random: Random, finesse: Finesse): Shape {
  const n = at[finesse]
  const tall = 7.7
  const [d, l] = [colour('#14241a'), colour('#4d6b41')]
  const tone = new Color()
  plant.solid(new ConeGeometry(n < 2 ? 0.74 : 0.46, 6, n < 2 ? 6 : 8, 1, true).translate(0, 4.5, 0), 5, (p) => tone.copy(d).multiplyScalar(0.7 + 0.06 * p.y))
  const [rows, round] = [[4, 3], [8, 4], [13, 6], [22, 8]][n]
  for (let j = 0; j < rows; j++) for (let i = 0; i < round; i++) {
    const t = j / (rows - 1)
    const long = (1 - t * 0.9) * (0.75 + random() * 0.35)
    const a = (i + j * 0.5 + random() * 0.4) / round * 6.2832
    frond(plant, new Vector3(0, 1.5 + t * 5.9 + random() * 0.12, 0), a, -0.1 + t * 0.5, long, long * (n < 2 ? 1.3 : 0.9), tone.copy(d).lerp(l, 0.2 + random() * 0.55 + t * 0.2).clone(), 1)
  }
  if (n) plant.trunk(0.13, 0.1, 2.4, colour('#6d5140'), BARK, n === 3 ? 7 : 5)
  return plant.build(tall)
}

/** An old blue cedar: a stem in two, and boughs that reach out level and hang a little at their tips. */
function cedar(plant: Plant, random: Random, finesse: Finesse): Shape {
  const n = at[finesse]
  const tall = 2.2
  const [d, l] = [colour('#2c403c'), colour('#8ba39a')]
  const tone = new Color()
  const lobes: Lobe[] = [[0, 0.62, 0, 0.9, 0.2], [0.16, 0.98, 0.1, 0.76, 0.19], [-0.14, 1.32, -0.08, 0.6, 0.18], [0.08, 1.64, 0.04, 0.42, 0.18], [0, 1.94, 0, 0.24, 0.2]]
  leaves(plant, random, lobes, [8, 16, 62, 170][n], [1, 0.8, 0.5, 0.34][n], n < 3 ? [MANY] : [SPRAY], '#26383a', '#82998e', tall, { inner: 0.78, core: n < 2 ? 'block' : 0, loose: 0.5, few: n < 3 })
  const round = [0, 4, 7, 11][n]
  lobes.forEach(([x, y, z, r], j) => {
    // the lowest are short, or they hang to the grass as spikes
    for (let i = 0; i < round; i++) frond(plant, new Vector3(x, y + 0.06, z), (i + j * 0.5 + random() * 0.5) / round * 6.2832, j ? 0.12 : 0.3, r * (j ? 1 : 0.84) * (1 + random() * 0.18), r * 0.62, tone.copy(d).lerp(l, 0.35 + random() * 0.5).clone(), n > 1 ? 2 : 1, BOUGH)
  })
  if (n) plant.trunk(0.085, 0.035, 1.8, colour('#6a5d50'), BARK, n === 3 ? 7 : 5)
  return plant.build(tall)
}

/** One tree or shrub of any kind, a unit high and a unit in reach. */
export function grow(kind: Kind, finesse: Finesse): Shape {
  if (kind === 'broad' || kind === 'fir' || kind === 'bush') return crown(kind, finesse)
  if (kind === 'laurel') return finesse === 2 ? laurel() : crown('bush', finesse)
  const plant = new Plant()
  const random = chance([...kind].reduce((sum, letter) => sum * LETTERS + letter.charCodeAt(0), 7) % 9973 + at[finesse])
  if (kind === 'spruce') return spruce(plant, random, finesse)
  if (kind === 'cedar') return cedar(plant, random, finesse)
  if (kind === 'palm' || kind === 'date') return palm(plant, random, finesse, kind === 'date')
  return lobed(plant, random, GROWN[kind]!, finesse)
}
