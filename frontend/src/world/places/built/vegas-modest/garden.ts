import { CapsuleGeometry, Color, CylinderGeometry, SphereGeometry, Vector3 } from 'three'
import { merged } from '../../kit/merge'
import type { Point, Spot } from '../../kit/building/Faces'
import type { Kit } from '../../kit/building/Kit'
import { chance } from '../../kit/random'
import { fromGeometry, shapeOf, values } from '../../kit/shape'
import type { Work } from '../kind'
import type { Baker } from './bake'
import { BRONZE, CEDAR, CONCRETE, DARK, PALE, put, STONE } from './house'
import { BED, CARPORT, POOL, TERRACE } from './measures'
import { agave, barrel, ocotillo, paloVerde, yucca } from './plants'
import { boulder } from '../../kit/Mould'
import { smooth } from '../../kit/noise'
import { type Lie, plentyOf, strew } from './strew'

// What lies round the house as somebody tends it: the terrace, the bed of golden barrels in their rows, a path of loose stones, and a few
// plants of the desert, each with room about it.

const grows = { finish: 'grown', casts: true, receives: true } as const

/** The pads of the path, from where somebody comes up to the pool, and along it to the steps of the house; then on to the carport. */
const WAY: readonly Spot[] = [[2.6, 31], [2.3, 26], [0.9, 20.5], [-0.25, 15.5], [-0.2, 10.4], [-2.4, 7.95], [-7, 7.95], [-10.4, 6.6], [-11.5, 2.6]]
const SIDEWAY: readonly Spot[] = [[-11.6, 4.6], [-15, 2.4], [-18, -2], [-20, -5.2]]
function along(line: readonly Spot[], every: number): { u: number; v: number; turn: number }[] {
  const found: { u: number; v: number; turn: number }[] = []
  let left = 0
  for (let i = 0; i + 1 < line.length; i++) {
    const [[a, b], [c, d]] = [line[i], line[i + 1]]
    const long = Math.hypot(c - a, d - b)
    for (; left < long; left += every) found.push({ u: a + (c - a) * left / long, v: b + (d - b) * left / long, turn: Math.atan2(c - a, d - b) })
    left -= long
  }
  return found
}
const PADS = [...along(WAY, 1.02), ...along(SIDEWAY, 1.02)]
/** Whether a spot is on the path. */
export const onPath = (u: number, v: number, wide: number) => PADS.some((pad) => Math.hypot(pad.u - u, pad.v - v) < wide)

/** Small lamps beside the path, a hand over the ground. */
const LOW: readonly Spot[] = [[4, 28.5], [0.4, 24], [2.2, 18.2], [-1.3, 16], [-15.4, 7.3], [-16.6, 1.6]]

/** Golden barrels: three rows of six, and that grid is the picture. */
const BARRELS = Array.from({ length: 18 }, (_, i): Spot => [BED.u[0] + 1.35 + (i % 6) * 2.06, BED.v[0] + 1.25 + Math.floor(i / 6) * 1.75])
const AGAVES = [[-16.2, 11.6, 1.5], [-15.9, 14.9, 1.15], [-12.6, 5.6, 1.25], [-10.6, 7.1, 0.9], [15.9, 5.4, 1.5], [15.6, 11.4, 1.3], [17.2, 8.4, 1.05], [0.1, 17.6, 0.95], [-7.6, 24.6, 1.25], [-9.3, 23.3, 0.85], [-3.4, 22.2, 1.2], [6.6, 21.6, 1.1]] as const
const BOULDERS = [[-15.6, 5.8, 1.05, 0.8, 0.85], [-17.1, 7, 0.66, 0.5, 0.6], [-16.4, 4.4, 0.5, 0.3, 0.45], [7.2, 15.8, 0.95, 0.56, 0.7], [8.7, 16.5, 0.55, 0.4, 0.5], [6, 16.6, 0.36, 0.22, 0.3], [17.4, 2.2, 1.15, 0.95, 0.9], [18.9, 1.5, 0.6, 0.45, 0.55], [-20.5, 14.5, 1.3, 0.9, 1.1], [20.6, 13.6, 1.4, 1, 1.1], [22.3, 14.2, 0.7, 0.5, 0.6], [-5.1, 21.3, 0.5, 0.34, 0.42], [-4.3, 21.8, 0.28, 0.17, 0.24], [5.4, 23, 0.42, 0.26, 0.36]] as const
export const TREES = { palo: [[-22.4, 3.4, 1.02, 0.3], [24.5, 7.5, 0.95, 2.1], [36, -6, 1.05, 4], [-31, -3, 0.9, 1]], ocotillo: [[-15.6, 18, 1.05, 2.2], [-21, 9.6, 0.95, 2], [18.6, 15.6, 1, 1], [22.5, 9, 0.9, 3], [9.8, 23.8, 0.86, 4]], yucca: [[-17.4, 17.6, 0.95, 1], [14.4, 19.2, 1, 2], [-24, 13, 1.1, 3], [24, 18.6, 1.15, 4], [-13, 33, 0.85, 0.5]] } as const
/** Whether something that is so wide would stand in what is laid out here. */
export const tended = (u: number, v: number, r: number) => (u > -16.5 - r && u < 16 + r && v > -14.5 - r && v < 15 + r) || (u > CARPORT.u[0] - 1 - r && u < CARPORT.u[1] + 1 + r && v > CARPORT.v[0] - 1 - r && v < CARPORT.v[1] + 1 + r)
  || onPath(u, v, 0.8 + r) || [...AGAVES, ...BOULDERS, ...TREES.palo, ...TREES.ocotillo, ...TREES.yucca].some(([a, b]) => Math.hypot(a - u, b - v) < 1.2 + r)

/** A lounger: a thin dark frame, a cream mattress, and a raised back towards the house. */
function lounger(k: Kit, u: number, v: number, y: number) {
  const [w, LINEN] = [0.36, '#e6dcc8']
  put(k, 'walnut', [u - w, u + w], [y + 0.2, y + 0.26], [v, v + 2], '#6a4a35')
  for (const a of [-w, w - 0.05]) for (const b of [0.2, 1.75]) put(k, 'bronze', [u + a, u + a + 0.05], [y, y + 0.2], [v + b, v + b + 0.05], BRONZE, 'bt')
  put(k, 'cloth', [u - w + 0.02, u + w - 0.02], [y + 0.26, y + 0.37], [v + 0.62, v + 1.98], LINEN)
  const back = (a: number, along: number, out: number): Point => [u + a, y + 0.3 + along * 0.56 + out * 0.83, v + 0.64 - along * 0.83 + out * 0.56]
  const [i, o, t, h] = [-w + 0.02, w - 0.02, 0.82, 0.1]
  k.quad('cloth', back(i, 0, h), back(o, 0, h), back(o, t, h), back(i, t, h), LINEN)
  k.quad('cloth', back(o, 0, 0), back(i, 0, 0), back(i, t, 0), back(o, t, 0), '#b9ae9b')
  k.quad('cloth', back(i, t, 0), back(i, t, h), back(o, t, h), back(o, t, 0), LINEN)
  k.quad('cloth', back(o, 0, h), back(o, 0, 0), back(o, t, 0), back(o, t, h), LINEN)
  k.quad('cloth', back(i, 0, 0), back(i, 0, h), back(i, t, h), back(i, t, 0), LINEN)
  put(k, 'cloth', [u - 0.24, u + 0.24], [y + 0.76, y + 0.88], [v - 0.02, v + 0.18], '#b4683f')
}

const LOUNGERS = [3, 5.9, 8.8, 11.7]
/** Gives the baker what is square here. */
export function laid({ at }: Work, { k }: Baker) {
  const { u: [l, r], v: [back, front], y } = TERRACE
  k.group = 'own terrace'
  put(k, 'slabs', [l, r], [y - 0.1, y], [back, front], PALE, 'b')
  k.quad('concrete', [l, y - 0.1, back], [r, y - 0.1, back], [r, y - 0.1, front], [l, y - 0.1, front], '#8b8276')
  put(k, 'concrete', [l + 0.2, r - 0.2], [-0.6, y - 0.1], [back + 0.2, front - 0.2], '#6f675d', 'b')
  put(k, 'lamp', [l + 0.2, r - 0.2], [y - 0.13, y - 0.1], [front - 0.18, front - 0.14], '#ffcf98')
  put(k, 'slabs', [l + 0.1, l + 1.5], [-0.3, y / 2], [front + 0.02, front + 0.4], PALE, 'b')
  for (const u of LOUNGERS) lounger(k, u, back + 1.2, y)
  // the low table, and the coffee of six in the morning that nobody has taken in
  k.lathe('walnut', 7.35, back + 2.3, [[0.16, y], [0.1, y + 0.05], [0.07, y + 0.3], [0.4, y + 0.36], [0.4, y + 0.4], [0, y + 0.4]], '#6a4a35', 12)
  for (const [u, v] of [[7.22, back + 2.2], [7.5, back + 2.42]] as const) k.lathe('cloth', u, v, [[0.08, y + 0.4], [0.085, y + 0.41], [0.03, y + 0.415], [0.045, y + 0.48], [0.04, y + 0.48], [0, y + 0.47]], '#ece5d8', 8)

  // the bed: a kerb of sandstone round black gravel
  k.group = 'own bed'
  const [[a, b], [c, d], high] = [BED.u, BED.v, BED.y]
  const T = 0.32
  for (const [u, v] of [[[a, b], [d - T, d]], [[a, b], [c, c + T]], [[a, a + T], [c + T, d - T]], [[b - T, b], [c + T, d - T]]] as const) {
    put(k, 'stone', u, [-0.4, high - 0.07], v, STONE, 'b')
    put(k, 'slabs', [u[0] - 0.03, u[1] + 0.03], [high - 0.07, high], [v[0] - 0.03, v[1] + 0.03], '#c2a486', 'b')
  }
  k.quad('cobbles', [a + T, high - 0.1, d - T], [b - T, high - 0.1, d - T], [b - T, high - 0.1, c + T], [a + T, high - 0.1, c + T], '#3a3636')

  // the carport: a thin roof of concrete on four posts of bronze, a back of split stone, and a floor of gravel
  k.group = 'own carport'
  const [[p, q], [e, f]] = [CARPORT.u, CARPORT.v]
  const g = Math.max(...[[p, e], [q, e], [q, f], [p, f]].map(([u, v]) => at(u, v)))
  put(k, 'concrete', [p - 0.4, q + 0.4], [g + 2.75, g + 3.05], [e - 0.4, f + 0.4], CONCRETE)
  k.quad('cedar', [p - 0.2, g + 2.74, e - 0.2], [q + 0.2, g + 2.74, e - 0.2], [q + 0.2, g + 2.74, f + 0.2], [p - 0.2, g + 2.74, f + 0.2], CEDAR)
  put(k, 'lamp', [p + 1, q - 1], [g + 2.7, g + 2.73], [(e + f) / 2 - 0.05, (e + f) / 2 + 0.05], '#ffcf98')
  put(k, 'stone', [p, p + 0.5], [g - 1.4, g + 2.75], [e, f], STONE, 'bt')
  for (const [u, v] of [[q - 0.2, e], [q - 0.2, f - 0.16], [(p + q) / 2, e], [(p + q) / 2, f - 0.16]] as const) put(k, 'bronze', [u, u + 0.16], [g - 1, g + 2.75], [v, v + 0.16], BRONZE, 'bt')
  put(k, 'slabs', [p, q], [g - 1, g + 0.06], [e, f], '#a8997f', 'b')

  // pads, and the lamps beside them
  k.group = 'own path'
  const random = chance(21)
  for (const { u, v, turn } of PADS) {
    const [w, h, t] = [0.5 + random() * 0.14, 0.33 + random() * 0.05, turn + (random() - 0.5) * 0.1]
    const [cu, cv] = [u + (random() - 0.5) * 0.1, v + (random() - 0.5) * 0.06]
    const ring = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, z]): Spot => [cu + s * w * Math.cos(t) + z * h * Math.sin(t), cv - s * w * Math.sin(t) + z * h * Math.cos(t)])
    const top = at(cu, cv) + 0.13
    const colour = ['#c4b296', '#b8a488', '#cdbda3'][Math.floor(random() * 3)]
    const p3 = ([x, z]: Spot, y3: number): Point => [x, y3, z]
    k.quad('slabs', p3(ring[3], top), p3(ring[2], top), p3(ring[1], top), p3(ring[0], top), colour)
    ring.forEach((corner, i) => {
      const next = ring[(i + 1) % 4]
      k.quad('slabs', p3(next, top - 0.16), p3(corner, top - 0.16), p3(corner, top), p3(next, top), '#8c7a62')
    })
  }
  for (const [u, v] of LOW) {
    const y0 = at(u, v)
    k.lathe('bronze', u, v, [[0.035, y0 - 0.2], [0.035, y0 + 0.5], [0.15, y0 + 0.52], [0.15, y0 + 0.55], [0, y0 + 0.57]], DARK, 8)
    k.lathe('lamp', u, v, [[0.06, y0 + 0.45], [0.06, y0 + 0.515]], '#ffcf98', 8)
  }
}

export function gardenLight(baker: Baker) {
  const [[p, q], [e, f]] = [CARPORT.u, CARPORT.v]
  baker.lamp({ from: [p + 1, 2.5, (e + f) / 2], to: [q - 1, 2.5, (e + f) / 2], colour: '#ffc487', power: 5, soft: 0.8, low: [p - 0.5, -3, e - 0.5], high: [q + 0.5, 3.1, f + 0.5] })
  baker.room({ low: [p - 0.5, -3, e - 0.5], high: [q + 0.5, 2.9, f + 0.5], open: [0.5, 0.7] })
}

/** Whoever lives here, on the last lounger but one, with a cup. */
function resident({ to }: Work) {
  const stand = { at: [LOUNGERS[2], TERRACE.y + 0.37, TERRACE.v[0] + 1.84] as const, turn: 0 }
  const bone = (a: Point, b: Point, r: number) => {
    const way = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    const long = way.length()
    return new CapsuleGeometry(r, long, 2, 8).rotateX(Math.acos(way.y / long)).rotateY(Math.atan2(way.x, way.z)).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2)
  }
  const shirt = merged([bone([0, 0.13, 0.02], [0, 0.42, -0.34], 0.145), bone([-0.19, 0.44, -0.3], [-0.27, 0.22, -0.1], 0.05), bone([0.19, 0.44, -0.3], [0.28, 0.24, -0.08], 0.05), bone([-0.27, 0.22, -0.1], [-0.16, 0.12, 0.12], 0.042)])
  const trousers = merged([bone([-0.09, 0.1, 0.05], [-0.11, 0.34, 0.42], 0.075), bone([0.09, 0.1, 0.05], [0.1, 0.09, 0.5], 0.075), bone([-0.11, 0.34, 0.42], [-0.11, 0.06, 0.74], 0.055), bone([0.1, 0.09, 0.5], [0.1, 0.07, 0.94], 0.055)])
  const skin = merged([new SphereGeometry(0.105, 12, 9).scale(0.9, 1.12, 1).translate(0, 0.66, -0.42), bone([0, 0.5, -0.4], [0, 0.58, -0.42], 0.045), bone([0.28, 0.24, -0.08], [0.2, 0.36, 0.14], 0.036), bone([-0.11, 0.04, 0.76], [-0.11, 0.1, 0.9], 0.04), bone([0.1, 0.07, 0.96], [0.1, 0.18, 1.02], 0.04)])
  const hair = new SphereGeometry(0.116, 12, 8, 0, Math.PI * 2, 0, 1.7).rotateX(-0.75).scale(0.94, 1.08, 1).translate(0, 0.675, -0.435)
  const cup = new CylinderGeometry(0.045, 0.034, 0.08, 10).translate(0.18, 0.4, 0.17)
  for (const [name, shape, colour] of [['shirt', shirt, '#e9e2d4'], ['trousers', trousers, '#5d6b74'], ['skin', skin, '#b07c5a'], ['hair', hair, '#33231b'], ['cup', cup, '#f0ebe0']] as const) {
    to.crowd(to.shape(`resident ${name}`, () => fromGeometry(shape, ['position', 'normal'])), [{ ...stand, colour: new Color(colour) }], { name: `resident ${name}`, frame: 'building', finish: 'cloth', casts: true, receives: true })
  }
}

/** Sheets of soft light: on the ground under lamps, and round whatever shines. */
function glows({ to, at }: Work) {
  const [position, across, tint]: number[][] = [[], [], []]
  const flat = (u: number, v: number, wide: number, deep: number, strength: number, y = at(u, v)) => {
    for (const [s, t] of [[-1, 1], [1, 1], [1, -1], [-1, 1], [1, -1], [-1, -1]]) {
      position.push(u + s * wide, Math.max(y, at(u + s * wide, v + t * deep)) + 0.14, v + t * deep)
      across.push(s, t, strength)
      tint.push(1, 0.56, 0.24)
    }
  }
  for (const [u, v] of LOW) flat(u, v, 1.9, 1.9, 0.34)
  flat((TERRACE.u[0] + TERRACE.u[1]) / 2, TERRACE.v[1] + 0.1, 7.6, 1.5, 0.3)
  flat((POOL.u[0] + POOL.u[1]) / 2, POOL.v[1] + 0.3, 11.5, 1, 0.2, 0)
  to.add(shapeOf({ position: values(position, 3), across: values(across, 3), tint: values(tint, 3) }), { name: 'own glows', frame: 'building', finish: 'haze' })
}

export function planting(work: Work) {
  const { to, at, detail, whole } = work
  const { near, usual } = plentyOf(detail)
  const random = chance(1966)
  const tone = (least = 0.88) => new Color().setScalar(least + random() * 0.26)
  const turned = () => random() * 6.28
  strew(to, 'barrel', () => barrel(near), BARRELS.map(([u, v]): Lie => { const s = 0.78 + random() * 0.14; return { at: [u, BED.y - 0.13, v], size: [s, s * (0.92 + random() * 0.14), s], turn: turned(), colour: tone() } }), { ...grows, name: 'own barrels' })
  strew(to, 'agave', () => agave(5, near), AGAVES.map(([u, v, wide]): Lie => ({ at: [u, at(u, v) + 0.04, v], size: wide / 1.9, turn: turned(), colour: tone() })), { ...grows, name: 'own agaves' })
  BOULDERS.forEach(([u, v, x, y, z], i) => strew(to, `boulder ${i}`, () => boulder(60 + i * 7, near ? (near === 2 ? 9 : 5) : 3, { cuts: 9, square: 10, rough: 0.03, light: '#b59a84', dark: '#85706a' }), [{ at: [u, at(u, v) + y * 0.42, v], size: [x, y, z], turn: turned() }], { finish: 'rock', casts: true, receives: true, name: 'own boulders' }))
  const ground = (u: number, v: number) => at(u, v) + 0.03
  TREES.palo.forEach(([u, v, size, turn], i) => strew(to, `palo ${i}`, () => paloVerde(31 + (i % 2) * 8, whole ? (i < 2 ? 2 : 1) : i < 2 || near ? 1 : 0), [{ at: [u, ground(u, v), v], size, turn }], { ...grows, name: 'palo verde' }))
  TREES.ocotillo.forEach(([u, v, size, turn], i) => strew(to, `ocotillo ${i < 2 ? i : 2 + i % 2}`, () => ocotillo(8 + (i % 2) * 5, i < 2 ? near || 1 : usual), [{ at: [u, ground(u, v), v], size, turn }], { ...grows, name: 'ocotillo' }))
  TREES.yucca.forEach(([u, v, size, turn], i) => strew(to, `yucca ${i % 2}`, () => yucca(4 + (i % 2) * 6, near ? 1 : 0), [{ at: [u, ground(u, v), v], size, turn }], { ...grows, name: 'yucca' }))
  resident(work)
  glows(work)
  work.cars([{ at: [(CARPORT.u[0] + CARPORT.u[1]) / 2 + 0.4, (CARPORT.v[0] + CARPORT.v[1]) / 2], turn: 0, colour: '#b59c7c' }])
}

/** A skin of raked grit over the land as it lies, dark where no sky reaches. */
export const SKIN = { at: [-1, 12], reach: 60 } as const
export function floor({ to, at, detail }: Work) {
  const { at: [mu, mv], reach } = SKIN
  const { grid } = plentyOf(detail)
  const n = Math.ceil(reach / grid) * 2
  const [position, normal, color, rim, index]: number[][] = [[], [], [], [], []]
  const lie = (u: number, v: number) => {
    let y = at(u, v) + 0.055
    for (const [p, q, a, , c] of BOULDERS) y += 0.12 * smooth(1.8, 1, Math.hypot((u - p) / a, (v - q) / c))
    return y
  }
  const [pale, warm, tone] = [new Color('#b39b80'), new Color('#96806c'), new Color()]
  const box = (u: number, v: number, [l, r]: readonly [number, number], [b, f]: readonly [number, number]) => Math.hypot(Math.max(0, l - u, u - r), Math.max(0, b - v, v - f))
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
    const [u, v] = [mu + (i - n / 2) * grid, mv + (j - n / 2) * grid]
    const e = 0.4
    position.push(u, lie(u, v), v)
    const face = new Vector3(lie(u - e, v) - lie(u + e, v), 2 * e, lie(u, v - e) - lie(u, v + e)).normalize()
    normal.push(face.x, face.y, face.z)
    let sky = 1
    for (const [p, q, a, , c] of BOULDERS) sky *= 1 - 0.45 * smooth(1.9, 0.9, Math.hypot((u - p) / a, (v - q) / c))
    sky *= 1 - 0.45 * smooth(1.6, 0, box(u, v, [-13.4, 13.7], [-12.3, 0.9])) // at the foot of what is built
    sky *= (1 - 0.3 * smooth(0.9, 0, box(u, v, BED.u, BED.v))) * (1 - 0.3 * smooth(0.9, 0, box(u, v, TERRACE.u, TERRACE.v)))
    const near = smooth(25, 13, Math.hypot(u, (v - 4) * 0.9))
    tone.copy(warm).lerp(pale, 0.25 + 0.65 * near + 0.2 * Math.sin(u * 0.13 + Math.sin(v * 0.09) * 2)).multiplyScalar(sky)
    color.push(tone.r, tone.g, tone.b)
    rim.push(smooth(reach, reach * 0.74, Math.hypot(u - mu, v - mv)) + near)
    if (i < n && j < n && Math.hypot(u - mu, v - mv) < reach + grid * 1.5) {
      const a = j * (n + 1) + i
      index.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2)
    }
  }
  to.add(shapeOf({ position: values(position, 3), normal: values(normal, 3), color: values(color, 3), rim: values(rim, 1) }, index), { name: 'grit', frame: 'building', finish: 'grit', receives: true })
}
