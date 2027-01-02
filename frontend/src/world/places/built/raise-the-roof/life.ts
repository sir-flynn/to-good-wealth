import { Color, Matrix4, Vector3 } from 'three'
import type { Point } from '../../kit/building/Faces'
import type { Kit } from '../../kit/building/Kit'
import type { Stand } from '../../kit/parts'
import { chance } from '../../kit/random'
import type { Shape } from '../../kit/shape'
import type { Work } from '../kind'
import { byTrench, onTrench, rockAt, trenchFloor } from './land'
import { type Fine, FLOOR, FOOT, PIT, trenchHalf } from './measures'
import { mix, noise, smooth } from '../../kit/noise'
import { Sheets, type Tone, tone } from './sheets'
import { beam } from './timber'

const COTTON = '#d6cdbb'
const SKIN = ['#80533b', '#63402c', '#8f6147']
const HEMS = ['#8f2f2a', '#2f5d46', '#b07f22', '#34508c', '#7a3a68', '#9c5a2a']

type Pose = 'stand' | 'staff' | 'sing' | 'sit' | 'talk' | 'bow' | 'walk'
/** A woman with the cloth over her head, a man with it about his shoulders, or a priest in a turban. */
type Dress = 'woman' | 'man' | 'priest'

/** Somebody in white cotton, looking along v: a long dress, or a tunic over narrow trousers, and over it the shawl with its woven border. */
function wrapped(pose: Pose, dress: Dress, hem: string, skin: string, fine: Fine): Shape {
  const s = new Sheets()
  const close = fine > 1
  const [sides, folds] = [[9, 3], [12, 3], [16, 4], [24, 6]][fine]
  const sat = pose === 'sit'
  const woman = dress === 'woman'
  const turn = { bow: 0.62, walk: 0.06, staff: 0.1, sing: -0.05 }[pose as string] ?? 0
  const hip = sat ? 0.5 : 0.94
  /** Bends the upper body forward from the hips. */
  const lean = ([u, y, v]: Point): Point => {
    const by = turn * smooth(hip - 0.12, hip + 0.3, y)
    return [u, hip + (y - hip) * Math.cos(by) - v * Math.sin(by), v * Math.cos(by) + (y - hip) * Math.sin(by)]
  }
  /** Cotton is bright on its folds and dim between them. */
  const cloth = (fold: number, by = 1): Tone => tone(COTTON, (0.6 + 0.4 * (0.5 + 0.5 * fold)) * by)
  const border = tone(hem)
  const fold = (j: number, i: number, more = 0) => Math.cos(j / sides * Math.PI * 2 * folds + Math.sin(i * 1.3 + more) * 0.8)
  /** A tube of cloth: height, half width, half depth and how far forward, from its hem upwards; `deep` is how deep its folds are at the hem. */
  const tube = (rows: readonly (readonly [number, number, number, number])[], deep: number, hemmed: number, paint = 1) => s.net('soft', rows.length, sides, (i, j) => {
    const [y, wide, far, on] = rows[i]
    const a = j / sides * Math.PI * 2
    const out = 1 + deep * fold(j, i, rows.length) * (1 - i / rows.length)
    return lean([Math.sin(a) * wide * out, y, Math.cos(a) * far * out + on])
  }, (i, j) => (i < hemmed ? border : cloth(fold(j, i, rows.length) * (1 - 0.5 * i / rows.length), paint)), { loop: true })

  // legs and feet, in sandals
  const step = pose === 'walk' ? 0.17 : 0
  for (const side of [-1, 1]) {
    const [x, z] = [side * 0.085, sat ? 0.44 : side * step]
    if (!woman && !sat) s.limb('soft', [[x, 0.86, 0], [x, 0.48, z * 0.3 + 0.02], [x, 0.14, z]], [0.1, 0.078, 0.058], cloth(0.3, 0.86), close ? 8 : 5)
    if (sat) s.limb('soft', [[x, 0.47, 0.34], [x, 0.14, z]], [0.07, 0.05], cloth(0.2, 0.84), close ? 8 : 5)
    s.limb('soft', [[x, 0.17, z - 0.01], [x, 0.07, z]], [0.04, 0.042], tone(skin), close ? 7 : 4)
    s.lump('soft', [x, 0.045, z + 0.07], [0.043, 0.034, 0.115], tone(skin), close ? 8 : 4, 0)
    if (close) {
      s.lump('soft', [x, 0.014, z + 0.065], [0.052, 0.014, 0.135], tone('#3a2417'), 8)
      s.limb('soft', [[x - 0.045, 0.03, z + 0.09], [x, 0.088, z + 0.075], [x + 0.045, 0.03, z + 0.09]], [0.011], tone('#3a2417'), 4)
    }
  }
  // the dress or the tunic
  if (sat) tube([[0.16, 0.2, 0.13, 0.36], [0.2, 0.2, 0.13, 0.36], [0.205, 0.2, 0.13, 0.36], [0.4, 0.21, 0.17, 0.32], [0.52, 0.225, 0.31, 0.15], [0.6, 0.225, 0.27, 0.11], [0.72, 0.2, 0.15, 0], [1.02, 0.2, 0.125, 0], [1.16, 0.09, 0.08, 0]], 0.1, woman ? 2 : 0, 0.92)
  else if (woman) tube([[0.1, 0.27, 0.235, 0], [0.16, 0.265, 0.23, 0], [0.165, 0.264, 0.229, 0], [0.4, 0.235, 0.195, 0], [0.7, 0.215, 0.17, 0], [0.96, 0.2, 0.145, 0], [1.3, 0.19, 0.12, 0], [1.46, 0.09, 0.08, 0]], 0.17, 2, 0.94)
  else tube([[0.5, 0.235, 0.18, 0], [0.54, 0.23, 0.178, 0], [0.8, 0.212, 0.162, 0], [1.04, 0.205, 0.14, 0], [1.32, 0.2, 0.12, 0], [1.46, 0.09, 0.08, 0]], 0.14, 0, 0.92)

  // the shawl: it hangs lower on one side, and its border goes right round it
  const neck = sat ? 1.16 : 1.47
  const low = sat ? 0.4 : dress === 'priest' ? 0.78 : 0.62
  const rows = close ? 9 : 5
  const shoulders = (t: number): readonly [wide: number, deep: number] => [mix(0.085, 0.262, smooth(0, 0.34, t)) + 0.035 * t, mix(0.085, 0.175, smooth(0, 0.42, t)) + 0.03 * t]
  s.net('soft', rows, sides, (i, j) => {
    const t = i < 3 ? 1 - [0, 0.07, 0.075][i] : (1 - (i - 2) / (rows - 3)) * 0.925
    const a = j / sides * Math.PI * 2
    const [wide, deep] = shoulders(t)
    const long = low * (1 + 0.2 * Math.sin(a + 0.6) + 0.05 * Math.sin(a * 3)) * (sat ? 1 - 0.25 * Math.max(0, Math.cos(a)) : 1)
    const out = 1 + 0.13 * fold(j, i, 2) * smooth(0.15, 1, t)
    const drop = t < 0.34 ? 0.13 * (t / 0.34) ** 1.6 : 0.13 + (t - 0.34) / 0.66 * (long - 0.13)
    return lean([Math.sin(a) * wide * out, neck - drop, Math.cos(a) * deep * out + (sat ? 0.05 * t : 0)])
  }, (i, j) => (i < 2 ? border : cloth(fold(j, i, 2))), { loop: true })
  // and one end of it is thrown over the shoulder, and falls down the back
  if (close && !sat) s.net('soft', 9, 4, (i, j) => {
    const t = i / 8
    const a = mix(0.9, -2.5, t)
    const y = neck - 0.34 + 0.3 * Math.sin(Math.min(1, t * 1.5) * Math.PI * 0.62) - Math.max(0, t - 0.62) * 1.25
    const height = y - (j / 3 - 0.5) * 0.2 * (1 + t * 0.4)
    // it lies on the shawl, wherever that is
    const [wide, far] = shoulders(Math.min(1, Math.max(0.1, 0.34 + (neck - height - 0.13) / (low - 0.13) * 0.66)))
    return lean([Math.sin(a) * (wide + 0.03), height, Math.cos(a) * (far + 0.03)])
  }, (i, j) => (j === 3 || i === 8 ? border : cloth(Math.cos(j * 2.1 + i * 0.4))))

  // the head
  const head = neck + 0.135
  const at = (x: number, y: number, z: number): Point => lean([x, head + y, z + 0.02])
  const [hx, hy, hz] = lean([0, head, 0.02])
  s.limb('soft', [lean([0, neck - 0.04, 0]), lean([0, neck + 0.06, 0.01])], [0.052, 0.048], tone(skin, 0.85), close ? 8 : 5)
  s.lump('soft', [hx, hy, hz], [0.076, 0.112, 0.092], tone(skin), close ? 12 : 6)
  if (close) {
    s.limb('soft', [at(0, 0.03, 0.088), at(0, -0.02, 0.108), at(0, -0.03, 0.094)], [0.009, 0.016, 0.014], tone(skin, 1.12), 5)
    for (const side of [-1, 1]) {
      s.lump('soft', at(side * 0.031, 0.018, 0.084), [0.014, 0.008, 0.008], tone('#120c0a'), 5)
      s.limb('soft', [at(side * 0.014, 0.036, 0.09), at(side * 0.05, 0.036, 0.077)], [0.006], tone('#1a100c'), 4)
    }
    s.lump('soft', at(0, -0.058, 0.083), [0.024, pose === 'sing' ? 0.015 : 0.008, 0.012], tone(pose === 'sing' ? '#1d0d0a' : '#54261f'), 6)
    if (dress === 'priest') s.lump('soft', at(0, -0.095, 0.055), [0.05, 0.055, 0.045], tone('#3d3733'), 8)
  }
  if (dress === 'priest') for (const [i, [y, r]] of ([[0.062, 0.103], [0.095, 0.106], [0.126, 0.09], [0.148, 0.055]] as const).entries()) s.lump('soft', at(0, y, -0.012), [r, 0.03, r], cloth(i % 2 ? 0.9 : 0.3), close ? 12 : 7)
  else if (dress === 'man') s.lump('soft', at(0, 0.03, -0.016), [0.083, 0.103, 0.093], tone('#17100d'), close ? 10 : 6)
  else { // the cloth over her head, open at the face and wide on the shoulders
    const columns = close ? 15 : 8
    const hood: readonly (readonly [number, number, number])[] = [[-0.3, 0.215, 2.62], [-0.22, 0.19, 2.56], [-0.13, 0.128, 2.4], [-0.02, close ? 0.113 : 0.122, 2.16], [0.07, close ? 0.112 : 0.13, 2.12], [0.118, close ? 0.088 : 0.115, 2.35], [0.145, close ? 0.03 : 0.07, 2.9], [0.157, 0.003, 3.1]]
    s.net('soft', hood.length, columns, (i, j) => {
      const [y, r, open] = hood[i]
      const a = Math.PI + (j / (columns - 1) * 2 - 1) * open
      const out = r * (1 + 0.07 * Math.cos(j * 2.1 + i))
      return at(Math.sin(a) * out, y, Math.cos(a) * out * 1.02 - 0.01)
    }, (i, j) => (close && i > 2 && (j === 0 || j === columns - 1) ? border : cloth(Math.cos(j * 2.1 + i))))
  }

  // arms: a sleeve to below the elbow, and then the arm itself
  const arm = (side: number, elbow: Point, wrist: Point, hand: Point) => {
    const from: Point = [side * 0.17, neck - 0.13, 0]
    const half: Point = [mix(elbow[0], wrist[0], 0.45), mix(elbow[1], wrist[1], 0.45), mix(elbow[2], wrist[2], 0.45)]
    s.limb('soft', [lean(from), lean(elbow), lean(half)], [0.07, 0.075, 0.07], (i, j) => (i > 3 ? cloth(-0.8) : cloth(Math.cos(j * 2 + i))), close ? 8 : 5)
    s.limb('soft', [lean(half), lean(wrist), lean(hand)], [0.036, 0.028, 0.032], tone(skin), close ? 7 : 4)
    if (close) s.lump('soft', lean(hand), [0.034, 0.045, 0.026], tone(skin, 1.08), 7)
  }
  const y = neck
  if (pose === 'sing') for (const side of [-1, 1]) arm(side, [side * 0.31, y - 0.35, 0.1], [side * 0.34, y - 0.14, 0.28], [side * 0.33, y - 0.03, 0.31])
  else if (pose === 'staff') for (const side of [-1, 1]) arm(side, [side * 0.27, y - 0.35, 0.14], [side * 0.08, y - 0.19, 0.31], [side * 0.035, y - 0.16 + side * 0.025, 0.34])
  else if (pose === 'bow') for (const side of [-1, 1]) arm(side, [side * 0.25, y - 0.36, 0.14], [side * 0.06, y - 0.2, 0.29], [side * 0.022, y - 0.12, 0.31])
  else if (sat) for (const side of [-1, 1]) arm(side, [side * 0.27, y - 0.34, 0.1], [side * 0.14, y - 0.49, 0.3], [side * 0.09, y - 0.5, 0.37])
  else {
    arm(-1, [-0.27, y - 0.36, 0.05], [-0.1, y - 0.4, 0.23], [-0.03, y - 0.38, 0.25])
    if (pose === 'talk') arm(1, [0.29, y - 0.35, 0.12], [0.3, y - 0.27, 0.34], [0.3, y - 0.23, 0.42])
    else if (pose === 'walk') arm(1, [0.27, y - 0.36, -0.06], [0.27, y - 0.55, 0.08], [0.265, y - 0.62, 0.12])
    else arm(1, [0.27, y - 0.38, 0.05], [0.09, y - 0.45, 0.24], [0.02, y - 0.44, 0.26])
  }
  if (pose === 'staff') { // the prayer stick that one leans on through the long services
    const [u, top, v] = lean([0, y - 0.14, 0.34])
    s.limb('soft', [[u, 0.01, v + 0.04], [u, top + 0.04, v]], [0.015], tone('#4a3323'), 6)
    s.limb('soft', [[u - 0.1, top + 0.075, v], [u, top + 0.045, v], [u + 0.1, top + 0.075, v]], [0.014, 0.02, 0.014], tone('#b98a45'), 6)
  }
  return s.shape()
}

/** The umbrella of a priest: purple cloth with gold on it, and a fringe. */
function umbrella(fine: Fine): Shape {
  const s = new Sheets()
  const sides = fine > 1 ? 24 : 12
  s.limb('soft', [[0, 0.95, 0], [0, 2.36, 0]], [0.014], tone('#a9803a'), 5)
  const rows: readonly (readonly [number, number, string])[] = [[0.62, 1.95, '#d0a040'], [0.625, 2.04, '#d0a040'], [0.58, 2.1, '#5f2a6d'], [0.44, 2.2, '#5f2a6d'], [0.4, 2.222, '#d0a040'], [0.34, 2.25, '#d0a040'], [0.3, 2.265, '#5f2a6d'], [0.02, 2.33, '#5f2a6d']]
  s.net('soft', rows.length, sides, (i, j) => {
    const [r, y] = rows[i]
    const a = j / sides * Math.PI * 2
    const dip = 1 - 0.035 * (j % 3 ? 0 : 1) * (i < 5 ? 1 : 0)
    return [Math.sin(a) * r * dip, y - (i ? 0 : 0.03 * (j % 2)), Math.cos(a) * r * dip]
  }, (i, j) => tone(rows[i][2], i < 2 && j % 2 ? 0.7 : 1), { loop: true })
  s.lump('soft', [0, 2.38, 0], [0.03, 0.05, 0.03], tone('#d0a040'), 6)
  return s.shape()
}

function crate(s: Sheets, [x0, y0, z0]: Point, [x1, y1, z1]: Point, paint: Tone) {
  s.net('soft', 2, 2, (i, j) => [j ? x1 : x0, i ? y1 : y0, z1], paint)
  s.net('soft', 2, 2, (i, j) => [j ? x0 : x1, i ? y1 : y0, z0], paint)
  s.net('soft', 2, 2, (i, j) => [x1, i ? y1 : y0, j ? z0 : z1], paint)
  s.net('soft', 2, 2, (i, j) => [x0, i ? y1 : y0, j ? z1 : z0], paint)
  s.net('soft', 2, 2, (i, j) => [j ? x1 : x0, y1, i ? z0 : z1], paint)
  s.net('soft', 2, 2, (i, j) => [j ? x1 : x0, y0, i ? z1 : z0], paint)
}

/** A plain wooden chair, looking along v. */
function chair(): Shape {
  const s = new Sheets()
  const wood = (by = 1) => tone('#7c5233', by)
  for (const x of [-0.19, 0.19]) {
    crate(s, [x - 0.02, 0, 0.15], [x + 0.02, 0.44, 0.19], wood(0.9))
    crate(s, [x - 0.02, 0, -0.2], [x + 0.02, 0.92, -0.16], wood(0.9))
    crate(s, [x - 0.012, 0.18, -0.17], [x + 0.012, 0.21, 0.16], wood(0.8))
  }
  crate(s, [-0.22, 0.43, -0.2], [0.22, 0.465, 0.21], wood(1.15))
  for (const y of [0.6, 0.72, 0.84]) crate(s, [-0.19, y, -0.19], [0.19, y + 0.065, -0.165], wood(1.05))
  return s.shape()
}

interface Somebody { at: readonly [u: number, v: number]; /** Radians from looking south, towards the east. */ turn: number; pose: Pose; dress?: Dress; y?: number; hem?: number; size?: number }

/** The heights that one may stand on: the rock, the floor of the pit, and the steps of the trench. */
const standAt = (u: number, v: number) => {
  if (Math.max(Math.abs(u), Math.abs(v)) < PIT) return FLOOR + 0.05
  const { apart, along } = byTrench(u, v)
  return apart < 1 ? trenchFloor(along) : rockAt(u, v)
}

/** Those who have come. They look at the church, at each other, or sing. The first ten are there on small screens too. */
const PEOPLE: readonly Somebody[] = [
  // before the main door
  { at: [-9.1, 1.1], turn: 1.75, pose: 'staff', dress: 'priest', hem: 2 }, { at: [-9.35, -0.75], turn: 1.25, pose: 'bow', hem: 0 }, { at: [-7.45, 0.15], turn: -1.4, pose: 'talk', y: FOOT, dress: 'priest', hem: 0 },
  // singing at the edge of the pit, on the far sides where whoever arrives sees them
  { at: [5.5, -12.7], turn: -0.15, pose: 'sing', hem: 3 }, { at: [6.4, -12.35], turn: -0.5, pose: 'staff', dress: 'priest', hem: 4 }, { at: [12.5, 5.6], turn: -1.7, pose: 'staff', dress: 'priest', hem: 0 }, { at: [12.9, 6.6], turn: -1.9, pose: 'sing', hem: 4 },
  // on their way over the rock
  { at: [-15.1, -3.9], turn: 1.35, pose: 'walk', dress: 'man', hem: 1 }, { at: [-15.9, -4.7], turn: 1.3, pose: 'walk', hem: 0 }, { at: [-12.9, -8.6], turn: 1.3, pose: 'staff', dress: 'priest', hem: 3 },
  { at: [-9.4, -2.1], turn: 1.1, pose: 'stand', hem: 2 }, { at: [-9.9, -1.7], turn: 1.3, pose: 'stand', dress: 'man', hem: 1 },
  { at: [4.5, -12.5], turn: 0.25, pose: 'sing', dress: 'man', hem: 1 }, { at: [3.6, -12.2], turn: 0.5, pose: 'stand', hem: 0 }, { at: [7.2, -11.9], turn: -0.7, pose: 'stand', hem: 2, size: 0.68 },
  { at: [-5.3, -12.5], turn: 0.9, pose: 'talk', hem: 3 }, { at: [-4.5, -12.7], turn: -1, pose: 'stand', dress: 'man', hem: 2 },
  { at: [12.5, 7.6], turn: -2.2, pose: 'bow', hem: 1 }, { at: [13.6, 7.3], turn: -1.9, pose: 'stand', dress: 'man', hem: 3 }, { at: [13.5, 6], turn: -1.6, pose: 'stand', hem: 5, size: 0.72 },
  { at: [-16.2, -3.9], turn: 1.4, pose: 'walk', hem: 4, size: 0.64 }, { at: [17.2, 0.5], turn: -1.5, pose: 'walk', hem: 2 }, { at: [15.1, 10.5], turn: -2.6, pose: 'talk', dress: 'man', hem: 5 },
  // and down in the trench, and out of it
  { at: [-7.9, 3.3], turn: 2.6, pose: 'walk', hem: 0 }, { at: [-8.8, 3.9], turn: 2.4, pose: 'walk', dress: 'man', hem: 3 },
]
/** Two rows under the finished arm in the east, which look at the church: most of them taken, and none of them moved. */
const CHAIRS: readonly (readonly [u: number, v: number, taken: boolean])[] = [0, 1].flatMap((row) => Array.from({ length: 5 }, (_, i) => [12.35 + row * 1.15, -2.3 + i * 1.02 + row * 0.08, (i * 3 + row * 2) % 5 < 3] as const))
const DRESSES: readonly Dress[] = ['woman', 'priest', 'woman', 'man']

export function life({ to }: Work, zero: number, fine: Fine) {
  const stands = new Map<string, { shape: () => Shape; list: Stand[] }>()
  const random = chance(1187)
  const put = (pose: Pose, dress: Dress, hem: number, at: Point, turn: number, size = 1) => {
    const key = `wrapped ${pose} ${dress} ${hem} ${fine}`
    const found = stands.get(key) ?? { shape: () => wrapped(pose, dress, HEMS[hem], SKIN[hem % SKIN.length], fine), list: [] }
    const tall = size * (0.94 + random() * 0.12)
    // no two lengths of cotton are of one white
    found.list.push({ at, turn, size: [tall, tall, tall], colour: new Color(['#ffffff', '#f4ead6', '#e6e4e2', '#fbf1e0'][Math.floor(random() * 4)]).multiplyScalar(0.9 + random() * 0.14) })
    stands.set(key, found)
  }
  for (const { at: [u, v], turn, pose, y = standAt(u, v), dress = 'woman', hem = 5, size } of fine > 1 ? PEOPLE : PEOPLE.slice(0, fine ? 10 : 7)) put(pose, dress, hem, [u, zero + y, v], turn, size)
  for (const [i, [u, v, taken]] of CHAIRS.entries()) if (taken && (fine > 1 || i % 2 === 0)) put('sit', DRESSES[i % 4], i % HEMS.length, [u, zero + rockAt(u, v), v], -Math.PI / 2 + (random() - 0.5) * 0.3)
  for (const [key, { shape, list }] of stands) to.crowd(to.shape(key, shape), list, { name: `own people ${key}`, frame: 'building', finish: 'soft', casts: true, receives: true })
  to.crowd(to.shape('chair', chair), CHAIRS.map(([u, v], i) => ({ at: [u, zero + rockAt(u, v), v], turn: -Math.PI / 2 + (noise(i * 3.3, 1, 1) - 0.5) * 0.2 })), { name: 'own chairs', frame: 'building', finish: 'soft', casts: true, receives: true })
  to.crowd(to.shape(`umbrella ${fine}`, () => umbrella(fine)), [{ at: [-8.86, zero + FLOOR + 0.05, 1.42] }, { at: [12.28, zero + rockAt(12.5, 5.6), 5.35] }], { name: 'own umbrellas', frame: 'building', finish: 'soft', casts: true, receives: true })
}

/** What the roofers have left on the rock: planks, a bench with the drawing on it, lime, rope, a ladder, and one yellow hat. */
export function goods(k: Kit, sheets: Sheets, zero: number, fine: Fine) {
  k.group = 'own builders'
  const on = (u: number, v: number, up = 0): Point => [u, zero + rockAt(u, v) + up, v]
  // a stack of planks on bearers, each layer a little askew
  const [pu, pv] = [7.6, 15.2]
  const ground = rockAt(pu, pv) + 0.05
  for (const du of [-2.2, 0, 2.2]) beam(k, [pu + du, zero + ground + 0.1, pv - 0.55], [pu + du, zero + ground + 0.1, pv + 0.55], 0.1, 0.24, '#9b7650')
  const layers = fine > 1 ? 7 : 3
  for (let i = 0; i < layers; i++) for (let j = 0; j < 4; j++) {
    if (i === layers - 1 && j > 1) continue
    const [y, v, slip] = [ground + 0.1 + (i + 1) * 0.42 / layers, pv - 0.42 + j * 0.28, (noise(i * 3.1, j * 5.7, 1) - 0.5) * 0.5]
    beam(k, [pu - 3 + slip, zero + y, v], [pu + 3 + slip, zero + y, v + (noise(j, i, 9) - 0.5) * 0.06], 0.25, 0.42 / layers - 0.008, ['#c49d72', '#b58d62', '#cda87d'][(i + j) % 3])
  }
  // a trestle bench
  const [bu, bv] = [12.9, 11.6]
  const top = rockAt(bu, bv) + 0.84
  for (const dv of [-0.22, 0, 0.22]) beam(k, [bu - 1.1, zero + top, bv + dv], [bu + 1.1, zero + top, bv + dv], 0.21, 0.05, '#b08a60')
  for (const du of [-0.75, 0.75]) for (const side of [-1, 1]) beam(k, [bu + du, zero + top - 0.05, bv + side * 0.08], on(bu + du, bv + side * 0.36, -0.05), 0.06, 0.07, '#a07a52')
  const group = sheets.group
  sheets.group = 'own builders'
  const pale = tone('#d8d2c0')
  sheets.limb('soft', [[bu - 0.75, zero + top + 0.06, bv + 0.12], [bu + 0.1, zero + top + 0.06, bv - 0.1]], [0.05], pale, 8)
  sheets.net('soft', 2, 5, (i, j) => [bu - 0.15 + j * 0.2, zero + top + 0.012 + 0.03 * (j === 4 || j === 0 ? 1 : 0), bv + (i ? -0.24 : 0.22)], pale)
  sheets.placed = new Matrix4().setPosition(new Vector3(bu + 0.82, zero + top, bv + 0.08))
  const hat = tone('#c99413')
  sheets.turned('soft', 0, 0, [[0.175, 0.01], [0.17, 0.022], [0.132, 0.03], [0.13, 0.08], [0.1, 0.135], [0.05, 0.158], [0, 0.163]], hat, fine > 1 ? 16 : 9)
  sheets.limb('soft', [[0, 0.1, 0.13], [0, 0.17, 0.05], [0, 0.17, -0.05], [0, 0.1, -0.13]], [0.016], hat, 5)
  // two tubs of lime, and a coil of rope
  for (const [u, v, r] of [[10.6, 13.6, 0.34], [11.35, 14.1, 0.3]]) {
    sheets.placed = new Matrix4().setPosition(new Vector3(...on(u, v)))
    sheets.turned('soft', 0, 0, [[r * 0.84, -0.1], [r, 0.42], [r * 0.95, 0.42], [r * 0.92, 0.33]], tone('#4f5557'), fine > 1 ? 16 : 9)
    sheets.turned('soft', 0, 0, [[r * 0.93, 0.34], [0, 0.37]], tone('#d9d5ca'), fine > 1 ? 16 : 9)
  }
  sheets.placed = new Matrix4().setPosition(new Vector3(...on(5.6, 13.7)))
  const turns = fine > 1 ? 72 : 24
  sheets.limb('soft', Array.from({ length: turns + 1 }, (_, i): Point => [Math.sin(i / turns * 25) * (0.3 + 0.03 * Math.sin(i * 1.7)), 0.03 + i / turns * 0.17, Math.cos(i / turns * 25) * (0.3 + 0.03 * Math.cos(i * 2.3))]), [0.026], tone('#b79a66'), fine > 1 ? 5 : 3)
  sheets.placed = null
  sheets.group = group
  // a ladder that leans on the open arm
  const [foot, head]: [Point, Point] = [on(5.9, 10.9 + 1.2, 0), [3.75, zero + 5.25, 12]]
  const rungs = 14
  for (const dv of [-0.21, 0.21]) beam(k, [foot[0], foot[1], foot[2] + dv], [head[0], head[1], head[2] + dv], 0.05, 0.08, '#a88258')
  for (let i = 1; i < rungs; i++) {
    const t = i / rungs
    beam(k, [mix(foot[0], head[0], t), mix(foot[1], head[1], t) - 0.02, mix(foot[2], head[2], t) - 0.21], [mix(foot[0], head[0], t), mix(foot[1], head[1], t) - 0.02, mix(foot[2], head[2], t) + 0.21], 0.035, 0.035, '#9b7650')
  }
}

/** How far along the trench a lantern hangs. */
const HUNG = 0.79
/** Candles set down by those who came, on the steps before the main door. */
export function candles({ to }: Work, sheets: Sheets, zero: number) {
  const spots: Point[] = ([[-7.5, -1.25, 0], [-7.62, -1.1, 0], [-7.55, 1.3, 0], [-7.9, 1.22, 1], [-8.25, -1.3, 2], [-8.2, 1.35, 2]] as const).map(([u, v, down]) => [u, zero + FOOT - down * (FOOT - FLOOR) / 7, v])
  const group = sheets.group
  sheets.group = 'own candles'
  for (const [i, [u, y, v]] of spots.entries()) sheets.limb('soft', [[u, y, v], [u, y + 0.1 + 0.05 * (i % 3), v]], [0.022], tone('#d9c48a'), 5)
  // and a lantern on the wall of the trench, for those who come down it
  const { at: [u0, v0], side: [a, b] } = onTrench(HUNG)
  const hung: Point = [u0 - a * (trenchHalf(HUNG) - 0.16), zero + trenchFloor(HUNG) + 2.15, v0 - b * (trenchHalf(HUNG) - 0.16)]
  const [lu, ly, lv] = hung
  const brass = tone('#5d4227')
  sheets.turned('soft', lu, lv, [[0.02, ly - 0.2], [0.11, ly - 0.17], [0.11, ly - 0.13]], brass, 8)
  sheets.turned('soft', lu, lv, [[0.12, ly + 0.15], [0.1, ly + 0.2], [0.02, ly + 0.29]], brass, 8)
  for (const t of [0.8, 2.37, 3.94, 5.51]) sheets.limb('soft', [[lu + Math.sin(t) * 0.1, ly - 0.14, lv + Math.cos(t) * 0.1], [lu + Math.sin(t) * 0.1, ly + 0.16, lv + Math.cos(t) * 0.1]], [0.008], brass, 4)
  sheets.limb('soft', [[lu, ly + 0.28, lv], [lu, ly + 0.4, lv], [lu - a * 0.3, ly + 0.44, lv - b * 0.3]], [0.012], brass, 4)
  sheets.group = group
  const flames = spots.map(([u, y, v], i) => ({ at: [u, y + 0.135 + 0.05 * (i % 3), v] as Point, size: 0.16 }))
  flames.push({ at: hung, size: 0.7 })
  to.crowd('lantern flame', flames, { name: 'candle flames', frame: 'building', finish: 'lampGlass' })
  to.crowd('glow', flames.map(({ at }) => ({ at })), { name: 'candle glow', frame: 'building', finish: 'lampGlow' })
}
