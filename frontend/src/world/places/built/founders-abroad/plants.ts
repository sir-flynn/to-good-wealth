import { Color, Vector3 } from 'three'
import type { Spot } from '../../kit/building/Faces'
import type { Stand } from '../../kit/parts'
import { leaves, type Lobe } from '../../kit/plants/crowns'
import { BARK, LOOSE, MANY, SPRAY } from '../../kit/plants/leafSheet'
import { Plant } from '../../kit/plants/Plant'
import { NATURE } from '../../kit/plants/kinds'
import { chance } from '../../kit/random'
import type { Shape } from '../../kit/shape'
import type { Work } from '../kind'
import { Clay } from './Clay'
import { EDGES, LEVELS, NORTH, SOUTH, STREET, terrace, towards } from './measures'

// What grows on the hills of Kigali and the kit has not: bananas, royal palms, jacaranda, and broad umbrella crowns.

/** A banana, 1 high: soft stems, and great leaves that rise, arch over and hang, torn by the wind. */
function banana(fine: 0 | 1 | 2, seed: number): Shape {
  const clay = new Clay()
  const random = chance(seed)
  const [many, along] = [[6, 2], [8, 4], [10, 7]][fine]
  const [deep, light, old] = [new Color('#4d6b25'), new Color('#86a53c'), new Color('#94873c')]
  for (let i = 0; i < many; i++) {
    const t = i / many
    const turn = i * 2.4 + random() * 0.5
    const rise = 1.5 - t * 1.15 + random() * 0.15
    const long = 0.5 + random() * 0.1 - (i < 2 ? 0.1 : 0)
    const wide = 0.085 + random() * 0.02
    const [dx, dz] = [Math.sin(turn), Math.cos(turn)]
    const tone = i > many - 3 ? old.clone().lerp(light, random() * 0.6) : deep.clone().lerp(light, random() * 0.75)
    const spine = (q: number) => { const out = long * (0.42 + 0.4 * t) * (q - 0.12 * q * q) * 1.5; return [out, 0.5 + long * (rise * q * 0.72 - (0.62 + rise * 0.16) * q * q)] as const }
    clay.skin('fronds', fine ? 2 : 1, along, (p, q, out) => {
      const side = p * 2 - 1
      const width = wide * Math.min(1, q * 5) * Math.sqrt(Math.max(0, 1 - Math.max(0, q - 0.6) ** 2 / 0.165))
      const [far, y] = spine(q)
      return out.set(dx * far + dz * side * width, y - Math.abs(side) * width * (fine ? 0.5 + q * 0.7 : 0), dz * far - dx * side * width)
    }, tone.getStyle(), [2, 1])
  }
  // one old leaf hangs dry against the stem
  clay.tube('fronds', [[0, 0, 0, 0.05], [0.004, 0.3, 0.004, 0.036], [0, 0.56, 0, 0.018]], '#8b8a52', [4, 5, 8][fine], 2)
  const shape = clay.shapes().get('fronds')!
  // the leaves tell their shares from their middle out, and the stem has none
  const { metres, position } = shape.attributes
  const stem = position.array.length / 3 - ([4, 5, 8][fine] + 1) * 5
  for (let i = 0; i < metres.array.length / 2; i++) metres.array[i * 2] = i < stem ? (fine ? metres.array[i * 2] - 1 : (metres.array[i * 2] - 1) || 0.001) : 0
  return shape
}

/** A royal palm, 1 high: a smooth grey stem, a green sheath, and a crown of long feathers. */
function royal(fine: 0 | 1 | 2): Shape {
  const clay = new Clay()
  const random = chance(12)
  const [many, along] = [[9, 3], [12, 5], [18, 8]][fine]
  clay.tube('fronds', [[0, 0, 0, 0.026], [0, 0.1, 0, 0.02], [0, 0.35, 0, 0.022], [0, 0.66, 0, 0.016]], '#a39c8f', [5, 6, 10][fine], 4)
  clay.tube('fronds', [[0, 0.655, 0, 0.018], [0, 0.72, 0, 0.017], [0, 0.79, 0, 0.007]], '#6f9440', [4, 5, 8][fine], 2)
  const stem = clay.shapes().get('fronds')!.attributes.position.array.length / 3
  for (let i = 0; i < many; i++) {
    const t = i / many
    const turn = i * 2.4 + random() * 0.4
    const rise = 1.35 - t * 1.5
    const long = 0.29 + random() * 0.05
    const [dx, dz] = [Math.sin(turn), Math.cos(turn)]
    clay.skin('fronds', 2, along, (p, q, out) => {
      const side = p * 2 - 1
      const width = 0.052 * Math.sqrt(Math.min(1, q * 4 + 0.05) * (1 - q * q * 0.85))
      const far = long * (q - 0.2 * q * q)
      return out.set(dx * far + dz * side * width, 0.765 + long * (rise * q - (0.75 + rise * 0.45) * q * q) - Math.abs(side) * width * 0.75, dz * far - dx * side * width)
    }, ['#4f7430', '#64893a', '#7a9a46'][i % 3], [2, 1])
  }
  const shape = clay.shapes().get('fronds')!
  const { metres } = shape.attributes
  for (let i = 0; i < metres.array.length / 2; i++) {
    metres.array[i * 2] = i < stem ? 0 : metres.array[i * 2] - 1
    if (i >= stem) metres.array[i * 2 + 1] = Math.min(9.99, metres.array[i * 2 + 1]) + 10
  }
  return shape
}

interface Crown { lobes: readonly Lobe[]; dark: string; light: string; tip?: string; tall: number; stem: readonly [foot: number, top: number, high: number, colour: string]; sprays: readonly [number, number, number]; size: number }
/** An umbrella crown in storeys, as the old shade trees here have, 1 high and 1 in reach. */
const SHADE: Crown = {
  lobes: [[0, 1.52, 0, 0.66, 0.24], [0.52, 1.34, 0.16, 0.48, 0.2], [-0.5, 1.38, -0.14, 0.5, 0.2], [0.08, 1.28, -0.56, 0.44, 0.18], [-0.12, 1.3, 0.55, 0.45, 0.18], [0.3, 1.1, 0.45, 0.3, 0.13]], tall: 1.78,
  dark: '#3a521e', light: '#86a047', stem: [0.075, 0.04, 1.35, '#7d6d5b'], sprays: [44, 190, 480], size: 0.3,
}
const JACARANDA: Crown = {
  lobes: [[0, 1.62, 0, 0.56, 0.4], [0.45, 1.34, 0.2, 0.46, 0.32], [-0.44, 1.4, -0.18, 0.46, 0.34], [0.05, 1.24, -0.5, 0.4, 0.28], [-0.1, 1.22, 0.5, 0.42, 0.28]], tall: 2.02,
  dark: '#66549a', light: '#a08ad2', tip: '#b3a0dd', stem: [0.065, 0.035, 1.25, '#6f6053'], sprays: [40, 130, 360], size: 0.28,
}
/** Bougainvillea over a wall. */
const FLOWERING: Crown = {
  lobes: [[0, 0.5, 0, 0.72, 0.42], [0.45, 0.4, 0.1, 0.5, 0.34], [-0.42, 0.44, -0.12, 0.52, 0.36]], tall: 0.95, dark: '#5c4a30', light: '#a83a72', tip: '#cf5592', stem: [0.05, 0.04, 0.3, '#6f6053'], sprays: [26, 70, 170], size: 0.3,
}
function crowned({ lobes, dark, light, tip, tall, stem: [foot, top, high, colour], sprays, size }: Crown, fine: 0 | 1 | 2): Shape {
  const plant = new Plant()
  const random = chance(sprays[2] + fine)
  leaves(plant, random, fine ? lobes : lobes.slice(0, 5), sprays[fine], size * [2, 1.5, 1][fine], fine < 2 ? [MANY] : [LOOSE, SPRAY], dark, light, tall, { inner: fine < 2 ? 0.74 : 0.7, core: fine < 2 ? 0 : 1, few: fine < 2, rough: fine < 2 ? 0 : 0.24, loose: 0.6, ...(tip && { tip }) })
  plant.trunk(foot, top, high, new Color(colour), BARK, [3, 5, 7][fine])
  // limbs that carry the storeys
  if (fine) for (const [x, y, z] of lobes.slice(1)) {
    const clay = new Clay()
    clay.tube('bark', [[0, high * 0.55, 0, foot * 0.55], [x * 0.5, (high * 0.55 + y) / 2 + 0.05, z * 0.5, foot * 0.4], [x * 0.9, y - 0.03, z * 0.9, foot * 0.22]], colour, 5, 3)
    const { attributes: { position, normal }, index } = clay.shapes().get('bark')!
    const tone = new Color(colour)
    for (const i of index!) plant.corner(new Vector3().fromArray(position.array, i * 3), new Vector3().fromArray(normal.array, i * 3), tone, 2.5 / 4 + (i % 3) * 0.01, 1 - (1.5 + (i % 2) * 0.01) / 3)
  }
  return plant.build(tall)
}

export type Own = 'banana' | 'royal' | 'shade' | 'jacaranda' | 'flowering'
const WIDE: Record<Own, number> = { banana: 1, royal: 1, shade: 0.56, jacaranda: 0.5, flowering: 0.95 }
export interface Planted { at: Spot; high: number; y?: number; wide?: number; /** Nearest to whoever arrives, with every leaf at every level. */ near?: boolean; /** Seen from afar alone. */ far?: boolean }

/** Plants some of our own kinds, each upright on the ground it stands on. */
export function grow({ to, at, detail }: Pick<Work, 'to' | 'at' | 'detail'>, kind: Own, trees: readonly Planted[], seed = 5) {
  const random = chance(seed)
  const groups = new Map<0 | 1 | 2, Stand[]>()
  const usual = detail.garden === 'whole' ? 2 : detail.shadows ? 1 : 0
  for (const { at: [u, v], high, y = terrace(u, v) ?? at(u, v), wide = 1, near = false, far = false } of trees) {
    const fine = near ? Math.max(1, usual) as 1 | 2 : far ? 0 : usual
    const light = 0.84 + random() * 0.3
    const reach = high * WIDE[kind] * wide
    groups.set(fine, [...(groups.get(fine) ?? []), { at: [u, y - 0.08, v], turn: random() * 6.3, size: [reach, high, reach], colour: new Color(light * (0.94 + random() * 0.1), light, light * (0.88 + random() * 0.16)) }])
  }
  const leafy = kind === 'banana' || kind === 'royal'
  for (const [fine, stands] of groups) to.crowd(to.shape(`${kind} ${fine}`, () => (kind === 'banana' ? banana(fine, 9) : kind === 'royal' ? royal(fine) : crowned({ shade: SHADE, jacaranda: JACARANDA, flowering: FLOWERING }[kind], fine))), stands, { name: `grown ${kind}`, frame: 'building', finish: leafy ? 'fronds' : 'leaves', casts: fine > 0, receives: true })
}

/** A clump of bananas: a few stems of different ages about a spot. */
const clump = ([u, v]: Spot, n: number, high: number, near = false): Planted[] => Array.from({ length: n }, (_, i) => {
  const a = i * 2.4 + u
  const r = i ? 0.55 + 0.28 * Math.sqrt(i) : 0
  return { at: [u + Math.sin(a) * r, v + Math.cos(a) * r] as const, high: high * (1 - 0.13 * (i % 4)), near }
})

/** Everything planted in the school's own ground and along its street. */
export function planting(work: Work) {
  const { plant, whole, detail } = work
  const some = whole ? 1 : detail.shadows ? 0.7 : 0.45
  const few = <T>(list: T[]) => list.slice(0, Math.max(1, Math.ceil(list.length * some)))
  grow(work, 'shade', [
    { at: [-3.4, 33.6], high: 10.5, near: true }, { at: [-22.5, 12.4], high: 11 }, { at: [30.5, 4.2], high: 9.5 }, ...few<Planted>([{ at: [-20, -12.5], high: 12.5 }, { at: [-34, 30], high: 11 }, { at: [-38, 2], high: 12 }, { at: [44, -8], high: 13 }, { at: [-5, -14.5], high: 9 }, { at: [45, 20], high: 10 }, { at: [3, -40], high: 12 }]),
  ])
  grow(work, 'jacaranda', few<Planted>([{ at: [-9.5, -13.8], high: 9.2 }, { at: [41, 7], high: 9 }, { at: [-36, 15], high: 8.5 }, { at: [29, -41], high: 10 }]), 8)
  grow(work, 'banana', [
    ...clump([-25.4, 3.4], 4, 4.6), ...clump([25.6, -3.4], 4, 4.8), ...clump([-27, 34.6], 5, 4.6), ...clump([-25.8, 20], 3, 4),
    ...few([...clump([37.5, 12.5], 5, 5), ...clump([-33, -8], 4, 5), ...clump([37.5, 19.5], 4, 4.2), ...clump([39, 29], 4, 4.4), ...clump([-31.5, 21], 4, 4.5), ...clump([30.5, -14.5], 3, 4.6), ...clump([-22, 43], 5, 4.4), ...clump([12, 46], 4, 3.4), ...clump([-6, 45], 5, 3.9), ...clump([-40, 44], 4, 4.5), ...clump([48, 36], 4, 4.5)]),
  ])
  const palms: Planted[] = []
  for (let u = -60; u <= 62; u += 9) if (Math.abs(u) > 3) palms.push({ at: [u, STREET.walk + 2.1], high: 10.5 + Math.abs(u * 7 % 5) * 0.5 })
  grow(work, 'royal', palms, 6)
  grow(work, 'flowering', [{ at: [-15, EDGES.ab + 0.9], high: 1.9, y: LEVELS.b }, { at: [-20.5, EDGES.ab + 0.9], high: 1.6, y: LEVELS.b }, { at: [-8, EDGES.ab + 0.8], high: 1.7, y: LEVELS.b }, { at: [33.1, 9.5], high: 2.6, y: LEVELS.c }, { at: [-27, 23.9], high: 1.8 }, { at: [10, EDGES.bc + 0.8], high: 1.7, y: LEVELS.c }, { at: [33, 24.3], high: 2.1 }, { at: [30.9, 34.2], high: 1.9, y: LEVELS.d + 0.25 }, { at: [10.6, 34.9], high: 1.4, y: LEVELS.d + 0.25 }], 9)
  // coffee and glossy shrubs along the foot of the yard, and round its corners
  const random = chance(19)
  const shrubs: { at: Spot; high: number; wide?: number }[] = []
  for (let u = NORTH; u < SOUTH; u += whole ? 2.3 : 3.2) if (Math.abs(u + 1.5) > 3.2) shrubs.push({ at: [u + random() * 0.7, EDGES.yard + 1.3 + random() * 0.9], high: 0.75 + random() * 0.45, wide: 0.85 + random() * 0.3 })
  plant('laurel', shrubs.filter(({ at: [u] }) => u > -4 && u < 22), 2)
  plant('laurel', shrubs.filter(({ at: [u] }) => u <= -4 || u >= 22), 1)
  if (detail.shadows) { // maize and beans on the plots
    const crops: { at: Spot; high: number; wide?: number }[] = []
    for (const [u0, v0, u1, v1, high] of [[38, -14, 50, -3, 0.75], [43, 11, 56, 21, 0.6], [-46, -15, -33, -5, 0.8], [-47, 5, -33, 13, 0.6], [14, 47, 27, 55, 0.55]]) for (let v = v0 + 0.9; v < v1; v += whole ? 2.7 : 4.5) for (let u = u0 + 0.5; u < u1; u += whole ? 2.2 : 4) crops.push({ at: [u + random() * 0.3, v + random() * 0.2], high: high * (0.8 + random() * 0.4), wide: 0.5 + random() * 0.2 })
    plant('bush', crops, 0)
  }
  plant('broad', few([[-46, -6, 10], [-44, 24, 9], [52, 4, 11], [50, 28, 9], [-50, 48, 10], [16, 62, 7], [-16, 60, 8], [55, 60, 10], [-4, 76, 9], [62, -14, 12]].map(([u, v, high]) => ({ at: [u, v] as Spot, high, wide: high * NATURE.broad.wide * 1.1 }))), 1)
}

/** Bananas and shade trees in the gardens down the slope, between the houses. */
export function slopes({ to, at, detail, whole }: Work) {
  const random = chance(61)
  const [bananas, shades]: Planted[][] = [[], []]
  const many = whole ? 130 : detail.shadows ? 60 : 26
  for (let i = 0; i < many; i++) {
    const [u, v] = towards(72 + random() * 190, 190 + random() * 160)
    bananas.push({ at: [u, v], high: 3.4 + random() * 1.6, far: !whole || Math.hypot(u, v) > 84 })
    if (i % 4 === 0) shades.push({ at: towards(90 + random() * 260, 185 + random() * 170), high: 7 + random() * 5, far: true })
  }
  grow({ to, at, detail }, 'banana', bananas, 31)
  grow({ to, at, detail }, 'shade', shades, 32)
}
