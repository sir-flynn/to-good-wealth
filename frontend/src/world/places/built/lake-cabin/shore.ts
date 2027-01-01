import { Color, IcosahedronGeometry, Vector3 } from 'three'
import type { Point } from '../../kit/building/Faces'
import type { Pen } from '../../kit/land/plan'
import { smooth } from '../../kit/noise'
import { BOUGH, COLUMNS, ROWS } from '../../kit/plants/leafSheet'
import { Plant } from '../../kit/plants/Plant'
import { chance } from '../../kit/random'
import { fromGeometry, type Shape, shapeOf, values } from '../../kit/shape'
import { shade } from '../../plain/paint'
import type { Work } from '../kind'
import { BELOW, floorAt, laid, lie } from './land'
import { BACK, DRIFT, FIRE, HALF, LAKE, PORCH, SHOAL, shore, STEPS } from './measures'
import type { Solid } from './Solid'

/** What is small: too loose to darken a corner, and never missed in the lake. */
const SMALL = { unmirrored: true, loose: true }
const ROCKS = ['#8f8a86', '#7f7c7a', '#9a8d80', '#86776c', '#77807a', '#94877f']

/** A boulder a metre in reach, worn round, its foot in the ground. */
function boulder(fine: boolean, seed: number): Shape {
  const stone = new IcosahedronGeometry(1, fine ? 3 : 1)
  const { position } = stone.attributes
  const [a, b] = [seed * 1.7, seed * 2.9]
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)]
    const k = 1 + 0.16 * Math.sin(x * 2.3 + a) * Math.sin(y * 2.9 + b) + 0.12 * Math.sin(z * 3.7 + b + x * 1.9) + 0.035 * Math.sin(x * 9 + z * 7 + a) * Math.sin(y * 8)
    const flat = Math.max(-0.5, y * 0.72 * k)
    position.setXYZ(i, x * k, flat, z * k * 0.86)
  }
  // smooth, though its faces share no corners: each is lit by where it points from the middle
  const { normal } = stone.attributes
  stone.computeVertexNormals()
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i) / 0.55, position.getZ(i)]
    const long = Math.hypot(x, y, z)
    const mix = [x / long * 0.8 + normal.getX(i) * 0.45, y / long * 0.8 + normal.getY(i) * 0.45, z / long * 0.8 + normal.getZ(i) * 0.45]
    const whole = Math.hypot(...mix)
    normal.setXYZ(i, mix[0] / whole, mix[1] / whole, mix[2] / whole)
  }
  const shape = fromGeometry(stone, ['position', 'normal'])
  const { array } = shape.attributes.position
  const many = array.length / 3
  return shapeOf({ ...shape.attributes, color: values(new Float32Array(many * 3).fill(1), 3), metres: values(Array.from({ length: many * 2 }, (_, i) => (i % 2 ? array[(i >> 1) * 3 + 1] + array[(i >> 1) * 3 + 2] * 0.6 : array[(i >> 1) * 3] + array[(i >> 1) * 3 + 2] * 0.5)), 2) })
}

/** Every boulder: its spot, its reach, and its height beside it. */
function boulders() {
  const random = chance(1910)
  const spots: { at: Point; size: [number, number, number]; turn: number; colour: string }[] = []
  const put = (u: number, v: number, reach: number) => spots.push({ at: [u, lie(u, v) + reach * 0.08, v], size: [reach * (0.9 + random() * 0.4), reach * (0.75 + random() * 0.4), reach], turn: random() * 6.3, colour: ROCKS[Math.floor(random() * ROCKS.length)] })
  for (const [u, v, n, most] of [[14, 23.4, 9, 1.05], [-15.5, 22.6, 8, 1.15], [27, 24.5, 9, 1.3], [-31, 23, 9, 1.2], [1.6, 23.9, 4, 0.5], [44, 24, 7, 1.2], [-47, 24, 7, 1.3]]) {
    for (let i = 0; i < n; i++) put(u + (random() - 0.5) * 7 * most, v + (random() - 0.35) * 4.4, most * (i ? 0.25 + random() * 0.5 : 1))
  }
  // those that hold up the bench, and a few in the slope
  for (let i = 0; i < 9; i++) put(-11 + random() * 22, 8.2 + random() * 5, 0.22 + random() * 0.42)
  return spots.filter(({ at: [u, , v] }) => Math.hypot(u - FIRE[0], v - FIRE[1]) > 2.4 && Math.hypot(u - 7.6, v - 14.4) > 2.5 && !onPath(u, v, 1.5))
}

/** Whether a spot lies on the way from the porch to the dock. */
export function onPath(u: number, v: number, near: number) {
  const { u0, v0, u1, v1 } = STEPS
  const t = Math.min(1.35, Math.max(-0.35, (v - v0) / (v1 - v0)))
  return Math.abs(u - (u0 + (u1 - u0) * Math.min(1, Math.max(0, t)))) < near && v > v0 - 3 && v < v1 + 4
}

/** The beach of flat round pebbles, from the foot of the slope to a little way under the water. */
function beach({ to, at, whole }: Work) {
  // in short steps before the cabin, and ever longer ones along the shore
  const many = whole ? 150 : 70
  const along = Array.from({ length: many + 1 }, (_, i) => {
    const t = i / many * 2 - 1
    return 54 * t + 96 * t ** 5
  })
  const across = [-8.6, -7.6, -6, -4, -2.4, -1.2, -0.5, 0, 0.7, 2.5]
  const position: number[] = []
  const index: number[] = []
  along.forEach((u, i) => {
    across.forEach((x, j) => {
      const ragged = j < 2 ? 0.8 * Math.sin(u * 0.7) + 0.6 * Math.sin(u * 1.9 + 1) : 0
      const v = shore(u) + x + ragged
      const own = lie(u, v) + 0.035 * Math.sin(u * 1.3 + v * 2.1) * (x < -0.5 ? 1 : 0)
      position.push(u, j ? (Math.abs(u) < 44 ? own : Math.max(at(u, v) + BELOW, own - 0.6 * smooth(44, 60, Math.abs(u)))) + (x < 0 ? 0.05 : 0) : at(u, v) - 0.35, v)
      if (i < many && j + 1 < across.length) {
        const n = i * across.length + j
        index.push(n, n + 1, n + across.length, n + across.length, n + 1, n + across.length + 1)
      }
    })
  })
  const normal = position.map((_, i) => [0, 0.994, 0.11][i % 3])
  const metres = Array.from({ length: position.length / 3 * 2 }, () => 0)
  to.add(shapeOf({ position: values(position, 3), normal: values(normal, 3), metres: values(metres, 2) }, index), { name: 'own beach', frame: 'building', finish: 'shingle', receives: true })
}

/** Where somebody arrives: a few stones that stand out of the lake, and rushes between them. */
function shoal({ to, whole }: Work, colour: (hex: string) => Color) {
  const random = chance(53)
  const [u, v] = SHOAL
  const stones = [[0.9, 0, 0.62, 0.02], [1.9, -0.7, 0.5, -0.04], [-0.5, 0.35, 0.3, -0.03], [1.5, 0.95, 0.26, -0.02], [-1.5, -0.5, 0.2, -0.04], [2.7, 0.4, 0.36, -0.02], [0.1, -1.1, 0.3, -0.02], [-0.1, 1, 0.16, -0.03], [2.2, 1.2, 0.18, -0.02]]
  to.crowd('boulder 1', stones.map(([x, z, size, up], i) => ({ at: [u + x, LAKE + up, v + z] as Point, size: [size * (i % 2 ? 0.85 : 1.05), size * (i % 2 ? 1.15 : 0.85), size * 0.9] as Point, turn: i * 2.3 + 0.4, colour: colour(ROCKS[i % 6]) })), { name: 'own boulders of the shoal', frame: 'building', finish: 'boulder', casts: true, receives: true })
  const rushes = Array.from({ length: whole ? 15 : 9 }, (_, i) => {
    const [x, z] = [[1.3, -0.2], [-0.7, 0.6], [2.4, 0.1]][i % 3]
    return { at: [u + x + (random() - 0.5) * 1.1, LAKE - 0.1, v + z + (random() - 0.5) * 0.7] as Point, size: [0.5, 0.8 + random() * 0.7, 0.5] as Point, turn: random() * 6.3, colour: colour(['#8a9152', '#6f8048', '#a3a064'][i % 3]) }
  })
  to.crowd(to.shape('rushes', () => tussock(whole ? 13 : 9, 0.026, 0.45)), rushes, { name: 'own rushes', frame: 'building', finish: 'blades', receives: true })
}

/** The bench, the slope and the floor of the wood, close to. Its first metre says how whole it is: under one it frays. */
function floor({ to, at, whole }: Work) {
  // close together before and beside the cabin, and far apart in the orchard behind
  const [near, far] = whole ? [1.5, 5] : [3, 9]
  const lines = (from: number, close: number, apart: number, to: number) => {
    const out: number[] = []
    for (let x = from; x < to - 0.01; x += x < close - 0.01 || x > apart - 0.01 ? far : near) out.push(x)
    return [...out, to]
  }
  const [us, vs] = [lines(-66, -36, 36, 66), lines(-106, -34, 999, 19.5)]
  const [nu, nv] = [us.length - 1, vs.length - 1]
  const [position, normal, metres, index]: number[][] = [[], [], [], []]
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const [u, v] = [us[i], vs[j]]
    const top = (a: number, b: number) => floorAt(a, b, at(a, b))
    const [du, dv] = [top(u + 1, v) - top(u - 1, v), top(u, v + 1) - top(u, v - 1)]
    const long = Math.hypot(du, 2, dv)
    position.push(u, top(u, v) + 0.03 + 0.1 * (1 - laid(u, v)) - 0.3 * smooth(8.6, 7, shore(u) - v), v)
    normal.push(-du / long, 2 / long, -dv / long)
    metres.push(Math.min(smooth(1, 14, u + 66), smooth(1, 14, 66 - u), smooth(1, 16, v + 106)), 0)
    if (i < nu && j < nv) index.push(...[0, nu + 1, 1, 1, nu + 1, nu + 2].map((k) => j * (nu + 1) + i + k))
  }
  to.add(shapeOf({ position: values(position, 3), normal: values(normal, 3), metres: values(metres, 2) }, index), { name: 'own floor of the wood', frame: 'building', finish: 'duff', receives: true })
}

/** Cobbles that stand out of the beach, where one comes close to them. */
function cobbles({ to, whole, detail }: Work, colour: (hex: string) => Color) {
  const random = chance(47)
  const many = whole ? (detail.corners ? 2200 : 700) : detail.shadows ? 200 : 50
  const stands = Array.from({ length: many }, () => {
    const u = (random() + random() - 1) * 34 - 1
    const x = -6.8 * random() ** 1.3 + 0.5
    const reach = (whole ? 0.05 : 0.09) + random() ** 4 * 0.3
    const wet = x > -0.6 ? 0.55 : 1
    const tone = colour(['#8a6257', '#72827a', '#8b8b8f', '#a08c6c', '#85868b', '#7c7471'][Math.floor(random() * 6)]).clone().multiplyScalar((0.8 + random() * 0.4) * wet)
    return { at: [u, lie(u, shore(u) + x) + 0.055, shore(u) + x] as Point, size: [reach * (1 + random() * 0.5), reach * 0.45, reach] as Point, turn: random() * 6.3, colour: tone }
  }).filter(({ at: [u, , v] }) => !onPath(u, v, 0.8) || v > 17)
  to.crowd(to.shape('cobble', () => fromGeometry(new IcosahedronGeometry(1, 0), ['position', 'normal'])), stands, { name: 'flowers cobbles', frame: 'building', finish: 'cloth', casts: true, receives: true, spare: 'detail', ...SMALL })
}

/** The fire on the beach, its ring of stones, and two logs to sit on. */
function fire(s: Solid, { to, lamps }: Work, colour: (hex: string) => Color) {
  const [u, v] = FIRE
  const y = lie(u, v) + 0.05
  to.crowd('boulder 1', Array.from({ length: 7 }, (_, i) => {
    const a = i / 7 * Math.PI * 2 + 0.2
    return { at: [u + Math.cos(a) * 0.55, y + 0.06, v + Math.sin(a) * 0.55] as Point, size: [0.2, 0.2, 0.17] as Point, turn: i * 2.1, colour: colour(ROCKS[i % 6]).clone().multiplyScalar(0.8) }
  }), { name: 'own stones of the fire', frame: 'building', finish: 'painted', casts: true, receives: true })
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI * 2 + 0.5
    s.bar('wood', [[u + Math.cos(a) * 0.42, y + 0.04, v + Math.sin(a) * 0.42], [u - Math.cos(a) * 0.06, y + 0.3, v - Math.sin(a) * 0.06]], 0.045, '#3a2a20', { sides: 6, ends: '#1d1714' })
  }
  s.ball('ember', [u, y + 0.04, v], [0.34, 0.1, 0.34], '#ff7a2e', 9)
  for (const [x, z, tall] of [[0, 0, 0.5], [0.13, 0.05, 0.33], [-0.11, 0.07, 0.38], [0.02, -0.12, 0.3]]) {
    s.bar('ember', [[u + x, y + 0.06, v + z], [u + x * 0.8, y + tall * 0.4, v + z * 0.8], [u + x * 0.3 + 0.03, y + tall, v + z * 0.4]], [0.07, 0.085, 0.004], (along) => (along < 0.3 ? '#ffd27a' : '#ff8a3a'), { sides: 6, ends: '' })
  }
  lamps.push({ u, v, y: y + 0.24, round: true })
  for (const [a, b, c, d] of [[-1.9, -1, -1.75, 1.05], [0.2, -1.95, 2.1, -1.55]]) {
    const [p, q]: Point[] = [[u + a, lie(u + a, v + b) + 0.25, v + b], [u + c, lie(u + c, v + d) + 0.25, v + d]]
    s.bar('wood', [p, q], [0.23, 0.21], '#75604f', { ends: '#d3a878', sawn: true })
  }
}

/** Logs that the lake has washed up, bare and silver. */
function driftwood(s: Solid) {
  for (const [u0, x0, u1, x1, r] of DRIFT) {
    const at = (t: number, up: number): Point => {
      const u = u0 + (u1 - u0) * t
      const v = shore(u) + x0 + (x1 - x0) * t + Math.sin(t * 5) * 0.16
      return [u, lie(u, v) + r * (0.9 + up), v]
    }
    s.bar('wood', [at(0, 0), at(0.25, 0.1), at(0.5, 0.15), at(0.75, 0.25), at(1, 0.5)], [r * 1.25, r, r * 0.92, r * 0.8, r * 0.5], '#a09a92', { ends: '#b5aea4' })
    for (const [t, out] of [[0.32, 0.5], [0.6, -0.6], [0.8, 0.4]]) {
      const [x, y, z] = at(t, 0.1)
      s.bar('wood', [[x, y, z], [x + out * 0.5, y + r + 0.16, z + out * 0.3], [x + out, y + r + 0.42, z + out * 0.5]], [r * 0.34, r * 0.22, r * 0.08], '#a8a29a', { sides: 5 })
    }
  }
}

/** Flat stones before the porch, and steps of log down the slope. */
function path(s: Solid, colour: (hex: string) => Color, { to }: Work) {
  const { u0, v0, u1, v1, count } = STEPS
  const random = chance(14)
  const flat = (u: number, v: number, size: number) => ({ at: [u, lie(u, v) - 0.03, v] as Point, size: [size * (0.85 + random() * 0.3), 0.13, size * (0.9 + random() * 0.3)] as Point, turn: random() * 6.3, colour: colour(ROCKS[Math.floor(random() * 6)]) })
  const slabs = [[0, 6.35, 0.5], [-0.7, 6.9, 0.48], [-1.3, 7.5, 0.42], [u1 + 0.1, v1 + 0.9, 0.5], [u1 - 0.1, v1 + 1.8, 0.46], [-5, v1 + 2.6, 0.5], [1, 6.5, 0.38], [2.2, 6.7, 0.42], [3.5, 6.5, 0.44], [5, 6, 0.42]].map(([u, v, size]) => flat(u, v, size))
  to.crowd('boulder 2', slabs, { name: 'own stones of the path', frame: 'building', finish: 'boulder', receives: true })
  const turn = Math.atan2(u1 - u0, v1 - v0)
  const [c, n] = [Math.cos(turn), Math.sin(turn)]
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count
    const [u, v] = [u0 + (u1 - u0) * t, v0 + (v1 - v0) * t]
    const y = Math.max(lie(u, v), lie(u - 0.8 * c, v + 0.8 * n), lie(u + 0.8 * c, v - 0.8 * n)) + 0.02
    s.bar('wood', [[u - 0.85 * c, y, v + 0.85 * n], [u + 0.85 * c, y, v - 0.85 * n]], 0.1, i % 2 ? '#8a6446' : '#94694a', { sides: Math.min(8, s.sides), ends: '#c49a6c', sawn: true })
    // earth trodden flat behind each
    s.at([u, y + 0.03, v - 0.28], turn * 180 / Math.PI, () => s.box('coat', [0, 0, 0], [1.4, 0.05, 0.42], '#7d6a50', 'b'))
  }
}

/** One tussock of long grass: blades about a middle, a unit high. */
function tussock(blades: number, wide: number, spread = 1): Shape {
  const random = chance(blades)
  const [position, normal, color, metres]: number[][] = [[], [], [], []]
  for (let i = 0; i < blades; i++) {
    const a = i * 2.4 + random()
    const [dx, dz] = [Math.sin(a), Math.cos(a)]
    const [out, high, off, turned] = [(0.15 + random() * 0.45) * spread, 0.5 + random() * 0.5, 0.32 * random(), a + 1.57 + random() - 0.5]
    const [su, sv] = [Math.sin(turned) * wide, Math.cos(turned) * wide]
    const light = 0.72 + random() * 0.5
    for (const [x, y, z] of [[dx * off - su, 0, dz * off - sv], [dx * off + su, 0, dz * off + sv], [dx * (off + out), high, dz * (off + out)]]) {
      position.push(x, y, z)
      normal.push(dx * 0.3, 0.92, dz * 0.3)
      const k = light * (y ? 1 : 0.42)
      color.push(k, k, k)
      metres.push(0, y ? 1 : 0)
    }
  }
  return shapeOf({ position: values(position, 3), normal: values(normal, 3), color: values(color, 3), metres: values(metres, 2) })
}

/** Bracken: fronds that rise and arch over, a unit in reach. */
function bracken(fronds: number): Shape {
  const plant = new Plant()
  const random = chance(61)
  const [at, light] = [new Vector3(), new Vector3()]
  for (let i = 0; i < fronds; i++) {
    const a = (i + random() * 0.6) / fronds * Math.PI * 2
    const [dx, dz, long, high] = [Math.sin(a), Math.cos(a), 0.75 + random() * 0.35, 0.5 + random() * 0.5]
    const tone = new Color('#7d9a48').multiplyScalar(0.7 + random() * 0.5)
    light.set(dx * 0.3, 0.9, dz * 0.3).normalize()
    const along = (t: number, side: number) => {
      const wide = side * (t ? t < 1 ? 0.27 : 0.07 : 0.04)
      return at.set(dx * (0.05 + t * long) + dz * wide, high * Math.sin(0.35 + t * 2) - 0.2, dz * (0.05 + t * long) - dx * wide)
    }
    for (const [t0, t1] of [[0, 0.55], [0.55, 1]]) for (const [t, side] of [[t0, -1], [t0, 1], [t1, 1], [t0, -1], [t1, 1], [t1, -1]]) {
      plant.corner(along(t, side), light, tone, (BOUGH % COLUMNS + (side > 0 ? 0.99 : 0.01)) / COLUMNS, 1 - (Math.floor(BOUGH / COLUMNS) + 0.99 - t * 0.98) / ROWS)
    }
  }
  return plant.build(1)
}

function undergrowth({ to, at, plant, whole, detail }: Work, colour: (hex: string) => Color) {
  const random = chance(1899)
  const clear = (u: number, v: number) => v < shore(u) - 7 && !onPath(u, v, 1.1) && !(Math.abs(u) < HALF + 1.3 && v > BACK - 1 && v < PORCH + 1.6) && !(Math.abs(u) < 2.4 && v > PORCH && v < 7.5)
  const grass: Parameters<typeof to.crowd>[1] = []
  const fern: typeof grass = []
  const many = whole ? 5600 : detail.shadows ? 1300 : 700
  for (let i = 0; i < many; i++) {
    const before = i % (whole ? 30 : 8) === 1 // thicker where the slope is seen from close by
    const u = before ? -1 + random() * 12 : (random() + random() - 1) * 50
    const v = before ? 7.5 + random() * 7 : i % 6 ? 17.8 - random() ** 1.3 * 46 : -28 - random() * 62
    // it grows in drifts, and hardly where needles lie
    if (!clear(u, v) || Math.hypot(u - 7.6, v - 15.5) < 1.6 || (!before && 0.5 + 0.5 * Math.sin(u * 0.55 + 2 * Math.sin(v * 0.31)) * Math.sin(v * 0.47 + u * 0.13) < random() * 0.75)) continue
    const edge = v > 7 && v < 17.5
    const size = (0.2 + random() * 0.34) * (edge || v < -28 ? 1.3 : 0.9) * (whole ? 1 : 1.4) * (before ? 0.72 : 1)
    const spot = { at: [u, floorAt(u, v, at(u, v)) - 0.03, v] as Point, turn: random() * 6.3 }
    if (random() < (Math.abs(u) > 11 || v < -7 ? 0.2 : 0.1)) fern.push({ ...spot, size: [size * 1.5, size * 1.3, size * 1.5], colour: colour(['#ffffff', '#e6efc8', '#cfe0c0'][i % 3]) })
    else grass.push({ ...spot, size: [size * 1.15, size, size * 1.15], colour: colour(['#a3a064', '#8a9152', '#b3a86e', '#6f8048'][i % 4]) })
  }
  const about = { frame: 'building', finish: 'blades', receives: true, ...SMALL } as const
  to.crowd(to.shape('tussock', () => tussock(whole ? 11 : 7, whole ? 0.035 : 0.045)), grass, { ...about, name: 'flowers of long grass' })
  to.crowd(to.shape('bracken', () => bracken(whole ? 6 : 5)), fern, { ...about, finish: 'leaves', name: 'flowers of bracken' })
  // snowberry and wild rose, in clumps
  const shrubs: { at: [number, number]; y: number; high: number; wide: number; tint: Color }[] = []
  for (let i = 0; i < (whole ? 46 : 30); i++) {
    const [u, v] = [(random() < 0.5 ? -1 : 1) * (7 + random() * 40), 15.5 - random() * 44]
    if (clear(u, v) && !(Math.abs(u) < 13 && v > 2)) {
      const high = 0.55 + random() * 0.7
      shrubs.push({ at: [u, v], y: floorAt(u, v, at(u, v)) - 0.16, high, wide: high * (0.8 + random() * 0.5), tint: new Color(1.05, 1.15, 0.95) })
    }
  }
  plant('bush', shrubs.filter(({ at: [u] }) => Math.abs(u) < 20), 2)
  to.unmirrored(() => plant('bush', shrubs.filter(({ at: [u] }) => Math.abs(u) >= 20), 1))
}

/** Everything between the cabin and the water. */
export function shoreline(s: Solid, work: Work) {
  const { to, whole } = work
  const tones = new Map<string, Color>()
  const colour = (hex: string) => tones.get(hex) ?? tones.set(hex, new Color(hex)).get(hex)!
  floor(work)
  beach(work)
  const spots = boulders()
  for (const n of [0, 1, 2]) to.crowd(to.shape(`boulder ${n}`, () => boulder(whole, n + 1)), spots.filter((_, i) => i % 3 === n).map((spot) => ({ ...spot, colour: colour(spot.colour) })), { name: `own boulders ${n}`, frame: 'building', finish: 'boulder', casts: true, receives: true })
  shoal(work, colour)
  cobbles(work, colour)
  fire(s, work, colour)
  driftwood(s)
  path(s, colour, work)
  undergrowth(work, colour)
}

/** The ground about the cabin: needles under the trees, long dry grass, earth that is trodden, and shade where walls and trunks stand. */
export function paintGround(pen: Pen) {
  const random = chance(262)
  const [reach, far] = [78, -78]
  pen.fillStyle = '#56512f'
  pen.fillRect(-reach, far, reach * 2, 100)
  for (let i = 0; i < 2600; i++) {
    const [u, v] = [(random() - 0.5) * 2 * reach, far + random() * 98]
    const wood = smooth(9, 17, Math.hypot(u * 0.8, v > 0 ? v * 0.35 : v + 2))
    const r = 0.5 + random() ** 2 * 2.6
    pen.fillStyle = random() < 0.25 + wood * 0.55 ? ['rgba(122,92,60,.26)', 'rgba(104,80,54,.24)', 'rgba(140,106,72,.22)'][i % 3] : ['rgba(122,128,70,.24)', 'rgba(150,146,88,.22)', 'rgba(78,92,50,.24)', 'rgba(94,108,56,.24)'][i % 4]
    pen.beginPath()
    pen.ellipse(u, v, r, r * (0.4 + random() * 0.4), random() * 3, 0, 7)
    pen.fill()
  }
  for (let i = 0; i < 9000; i++) { // needles, cones, twigs
    const [u, v] = [(random() - 0.5) * 2 * reach, far + random() * 98]
    pen.fillStyle = ['rgba(150,112,76,.5)', 'rgba(86,64,44,.5)', 'rgba(170,164,104,.45)', 'rgba(70,84,44,.45)'][i % 4]
    pen.beginPath()
    pen.ellipse(u, v, 0.05 + random() * 0.16, 0.03 + random() * 0.05, random() * 3, 0, 7)
    pen.fill()
  }
  // the yard and the way down
  const { u0, v0, u1, v1 } = STEPS
  pen.lineCap = 'round'
  for (const [wide, dark] of [[3.4, 0.25], [2.5, 0.35], [1.7, 0.5]]) {
    pen.strokeStyle = `rgba(138,116,88,${dark})`
    pen.lineWidth = wide
    pen.beginPath()
    pen.moveTo(5.4, 6)
    pen.quadraticCurveTo(0, 6.9, u0, v0)
    pen.lineTo(u1, v1)
    pen.lineTo(-5, 21)
    pen.stroke()
  }
  for (let v = BACK - 1; v <= PORCH + 1; v += 1.4) for (let u = -HALF - 0.6; u <= HALF + 1; u += 1.4) shade(pen, u, v, 2.2, 0.16)
}
