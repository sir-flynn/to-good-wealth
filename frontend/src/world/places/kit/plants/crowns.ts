import { type BufferGeometry, Color, ConeGeometry, IcosahedronGeometry, OctahedronGeometry, Vector3 } from 'three'
import { chance, type Random } from '../random'
import type { Shape } from '../shape'
import { BARK, BOUGH, COLUMNS, DENSE, LAUREL, LOOSE, MANY, ROWS, SPRAY, THICK } from './leafSheet'
import { Plant } from './Plant'

export type Tree = 'broad' | 'fir' | 'bush'
/** 2 for close by, 1 for the middle distance, 0 for far off, and a bare sketch for the smallest screens. */
export type Finesse = 'sketch' | 0 | 1 | 2

/** A round mass of leaves: its middle, how far it reaches to the side, and how far up. */
export type Lobe = readonly [x: number, y: number, z: number, across: number, up: number]
export interface Leaves {
  /** How large the dark core is beside the crown. */
  inner?: number
  /** How far sprays turn from the way out. */
  loose?: number
  /** How finely the core is cut: 0 and up for a ball, or a simple block for the barest sketch. */
  core?: number | 'block'
  /** The colour of the top. */
  tip?: string
  /** A crown of few sprays: its core is as light as they are, with leaves as small, and none of them stands out past it. */
  few?: boolean
  /** How uneven the core is, 0 to 1, so that it never shows as a ball between the leaves. */
  rough?: number
}

const colour = (hex: string) => new Color(hex)
const clamp = (value: number) => Math.min(1, Math.max(0, value))
const [V, N, F, SPARE] = Array.from({ length: 4 }, () => new Vector3())
const TONE = new Color()

/** Draws the corners of a ball in by chance, each the same for every face it belongs to. */
function uneven(body: BufferGeometry, [x, y, z]: readonly [number, number, number], rough: number) {
  const { position } = body.attributes
  const whole = (value: number) => Math.round(value * 1000)
  for (let i = 0; i < position.count; i++) {
    V.fromBufferAttribute(position, i)
    const own = Math.abs(Math.sin(whole(V.x) * 12.9898 + whole(V.y) * 78.233 + whole(V.z) * 37.719) * 43758.5453) % 1
    V.sub(SPARE.set(x, y, z)).multiplyScalar(1 - rough * own).add(SPARE)
    position.setXYZ(i, V.x, V.y, V.z)
  }
}

/** Sprays over lobes. The core is the same lobes, smaller and darker. */
export function leaves(plant: Plant, random: Random, lobes: readonly Lobe[], count: number, size: number, cells: readonly number[], dark: string, light: string, tall: number, { inner = 0.8, loose = 0.75, core = 1, tip, few = false, rough = 0 }: Leaves = {}) {
  const wild = (reach: number) => (random() - 0.5) * reach
  const [d, l, end] = [colour(dark), colour(light), tip ? colour(tip) : null]
  const top = Math.max(...lobes.map(([, y, , , up]) => y + up))
  const base = Math.min(...lobes.map(([, y, , , up]) => y - up))
  const areas = lobes.map(([, , , across, up]) => across * (across + up))
  const all = areas.reduce((a, b) => a + b)
  lobes.forEach(([x, y, z, r, h], o) => {
    /** Light falls on it as on the crown it belongs to. */
    const falls = (p: Vector3) => N.set((p.x - x) / r, (p.y - y) / h + 0.35, (p.z - z) / r).add(SPARE.set(p.x, (p.y - (top + base) / 2) / tall, p.z).multiplyScalar(0.5)).normalize()
    const within = (p: Vector3) => lobes.some(([X, Y, Z, R, H], j) => j !== o && ((p.x - X) / R) ** 2 + ((p.y - Y) / H) ** 2 + ((p.z - Z) / R) ** 2 < 0.62)
    const body = (core === 'block' ? new OctahedronGeometry(1) : new IcosahedronGeometry(1, core)).scale(r * inner, h * inner, r * inner).translate(x, y, z)
    if (rough) uneven(body, [x, y, z], rough)
    plant.solid(body, few ? THICK : DENSE, (p) => TONE.copy(d).lerp(l, (few ? 0.1 : rough ? 0.2 : 0) + (few ? 0.66 : 0.32) * Math.max(0, (p.y - base) / (top - base))), falls)
    const many = Math.round(count * areas[o] / all)
    const some = () => size * (0.75 + random() * 0.55)
    for (let i = 0; i < many; i++) {
      const t = 1 - 2 * (i + 0.5) / many
      const a = i * 2.39996 + o
      const s = Math.sqrt(1 - t * t)
      const first = few ? some() : 0
      const k = few ? Math.min(0.95, 1.1 - first * 0.34 / r) : 0.86 + random() * 0.2
      V.set(x + Math.cos(a) * s * r * k, y + t * h * k, z + Math.sin(a) * s * r * k)
      if (V.y < base + 0.02 * tall || within(V)) continue
      const up = (V.y - base) / (top - base)
      falls(V)
      F.copy(N).add(SPARE.set(wild(loose * 2), wild(loose * 2), wild(loose * 2)))
      TONE.copy(d).lerp(l, clamp(0.18 + up * 0.7 + wild(0.4)))
      if (end) TONE.lerp(end, clamp((up - 0.36) * 1.9 + wild(0.7)))
      const w = first || some()
      plant.spray(V, F, N, w, w, random() * 6.3, cells[Math.floor(random() * cells.length)], TONE)
    }
  })
}

const BROAD: Lobe[] = [
  [0, 1.62, 0, 0.66, 0.66], [0.46, 1.2, 0.2, 0.5, 0.46], [-0.42, 1.28, -0.26, 0.52, 0.5], [0.05, 1.05, -0.5, 0.48, 0.42], [-0.16, 1.02, 0.5, 0.5, 0.42], [0.3, 1.7, -0.3, 0.42, 0.42], [-0.3, 1.74, 0.26, 0.42, 0.4],
]
const WHOLE: Lobe = [0, 1.2, 0, 0.9, 1.05]
const BUSH: Lobe[] = [[0, 0.5, 0, 0.72, 0.52], [0.42, 0.36, 0.14, 0.5, 0.36], [-0.38, 0.4, -0.2, 0.52, 0.4], [-0.1, 0.34, 0.46, 0.46, 0.34]]
const LAURELS: Lobe[] = [[0, 0.62, 0, 0.7, 0.66], [0.5, 0.48, 0.2, 0.52, 0.5], [-0.5, 0.52, 0.14, 0.54, 0.54], [0.1, 0.46, -0.5, 0.52, 0.48], [-0.1, 0.42, 0.52, 0.5, 0.44]]
const TRUNK = '#7c6d5c'

/** Set by the length of its name in the first drawing of it, and kept so that every tree stays as it was approved. */
const runFor = (letters: number, finesse: Finesse) => chance(letters * 31 + Number(finesse === 'sketch' ? 0 : finesse) * 7)

/** One tree or shrub, a unit high and a unit in radius. */
export function crown(kind: Tree, finesse: Finesse): Shape {
  const plant = new Plant()
  const random = runFor(kind.length, finesse)
  if (kind === 'fir') return fir(plant, random, finesse)
  if (kind === 'bush') {
    if (finesse === 'sketch') leaves(plant, random, [[0, 0.42, 0, 0.8, 0.46]], 7, 0.95, [MANY], '#2b3b17', '#6d7f3a', 1, { inner: 0.85, core: 'block', few: true })
    else if (finesse === 2) leaves(plant, random, BUSH, 130, 0.4, [SPRAY, LOOSE], '#263514', '#6d7f3a', 1, { inner: 0.8, core: 1 })
    else leaves(plant, random, BUSH, 30, 0.62, [MANY], '#2b3b17', '#6d7f3a', 1, { inner: 0.82, core: 0, loose: 0.55, few: true })
    return plant.build(1)
  }
  const tall = 2.3
  if (finesse === 2) {
    leaves(plant, random, BROAD, 400, 0.34, [SPRAY, LOOSE, LOOSE], '#2a3a14', '#7f8f44', tall, { inner: 0.76, rough: 0.2 })
    plant.trunk(0.09, 0.055, 1.1, colour(TRUNK), BARK, 7)
  } else if (finesse === 1) {
    leaves(plant, random, BROAD, 92, 0.58, [MANY], '#2f4018', '#7f8f44', tall, { inner: 0.83, core: 0, loose: 0.6, few: true })
    plant.trunk(0.085, 0.06, 0.95, colour(TRUNK), BARK, 5)
  } else if (finesse === 0) leaves(plant, random, [WHOLE], 14, 1.05, [MANY], '#2b3b14', '#6d7e3a', tall, { inner: 0.82, core: 0, few: true })
  else leaves(plant, random, [WHOLE], 9, 1.3, [MANY], '#2b3b14', '#6d7e3a', tall, { inner: 0.82, core: 'block', few: true })
  return plant.build(tall)
}

/** Rows of boughs about a dark cone, each with its root at the stem and its tip hanging. */
function fir(plant: Plant, random: Random, finesse: Finesse): Shape {
  const wild = (reach: number) => (random() - 0.5) * reach
  const [d, l] = [colour('#1d312b'), colour('#5f8064')]
  const near = finesse === 1 || finesse === 2
  plant.solid(new ConeGeometry(near ? 0.5 : 0.78, 4.5, near ? 7 : 6, 1, true).translate(0, 2.72, 0), THICK, (p) => TONE.copy(d).multiplyScalar(0.8 + 0.1 * p.y))
  const [rows, round] = finesse === 'sketch' ? [4, 3] : [[6, 5], [11, 7], [17, 10]][finesse]
  for (let j = 0; j < rows; j++) for (let i = 0; i < round; i++) {
    const t = j / (rows - 1)
    const y = 0.6 + t * (near ? 4.05 : 3.1) + wild(0.12)
    const long = (1.12 - t * (near ? 0.86 : 0.7)) * (0.88 + random() * 0.24)
    const a = (i + j * 0.5 + wild(0.5)) / round * 6.283
    const [dx, dz] = [Math.sin(a), Math.cos(a)]
    const droop = 0.72 - t * 0.3 + wild(0.2)
    const root = new Vector3(dx * 0.02, y + 0.12, dz * 0.02)
    N.set(dx * 0.8, 0.62, dz * 0.8).normalize()
    TONE.copy(d).lerp(l, Math.min(1, 0.25 + random() * 0.55 + t * 0.2))
    const out = new Vector3(dx, -droop, dz).normalize()
    const beside = new Vector3(dz, wild(0.3), -dx)
    const w = long * (near ? 1.05 : 1.45)
    for (const [p, q] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) {
      V.copy(root).addScaledVector(beside, p * w / 2).addScaledVector(out, q * long * 1.06)
      plant.corner(V, N, TONE, (BOUGH % COLUMNS + (p > 0 ? 0.99 : 0.01)) / COLUMNS, 1 - (Math.floor(BOUGH / COLUMNS) + (q ? 0.01 : 0.99)) / ROWS)
    }
  }
  if (finesse !== 'sketch') plant.trunk(0.09, 0.07, 0.8, colour('#6d5140'), BARK, finesse === 2 ? 7 : 5)
  return plant.build(5)
}

/** An evergreen with broad leaves, as banks and hedges are made of. */
export function laurel(): Shape {
  const plant = new Plant()
  leaves(plant, runFor('laurel'.length, 2), LAURELS, 260, 0.33, [LAUREL, LAUREL, LOOSE], '#1c2c14', '#5c7a34', 1.25, { inner: 0.84, loose: 0.65 })
  return plant.build(1.25)
}
