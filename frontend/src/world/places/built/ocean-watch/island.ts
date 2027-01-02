import { Matrix4 } from 'three'
import { chance } from '../../kit/random'
import { shapeOf, values } from '../../kit/shape'
import type { Work } from '../kind'
import { Solid } from '../../kit/building/Solid'
import { smooth } from '../../kit/noise'

// Pico and its mountain, far over the water to the north: drawn by us from how high it stands at each bearing, as anybody sees it from a
// boat. No map carries it here, as the mountain lies further off than the ground of a place reaches. Metres east and south of the ship.

const RAD = Math.PI / 180
/** Reads a few values at bearings that are `step` degrees apart, smoothly. */
const read = (from: number, step: number, steps: readonly number[], at: number) => {
  const k = Math.min(steps.length - 1.0001, Math.max(0, (at - from) / step))
  const i = Math.floor(k)
  return steps[i] + (steps[i + 1] - steps[i]) * smooth(0, 1, k - i)
}
/** From 300 degrees, where the land ends in the west, to 445, which is 85. In kilometres and in hundreds of metres. */
const [WEST, EAST] = [298, 441]
/** The shore as it runs on the whole, and with its points and coves. */
const shoreAt = (b: number) => 1000 * read(298, 24, [13.2, 6.9, 5.6, 5.1, 4.6, 4.35, 5.6], b)
const coast = (b: number) => shoreAt(b) + 75 * Math.sin(b * 1.3) + 45 * Math.sin(b * 3.1 + 1)
const crest = (b: number) => 100 * (read(300, 20, [2, 3.4, 5.6, 5.9, 7.3, 8.1, 7.6], b) + 0.2 * Math.sin(b * 0.31))
const PEAK = { bearing: 320, far: 15_000 }
const [PX, PZ] = [Math.sin(PEAK.bearing * RAD) * PEAK.far, -Math.cos(PEAK.bearing * RAD) * PEAK.far]

const hash = (x: number, z: number) => {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453
  return s - Math.floor(s)
}
const noise = (x: number, z: number) => {
  const [i, j] = [Math.floor(x), Math.floor(z)]
  const [a, b] = [smooth(0, 1, x - i), smooth(0, 1, z - j)]
  return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b
}
const rough = (x: number, z: number) => noise(x, z) * 0.55 + noise(x * 2.1 + 5, z * 2.1) * 0.28 + noise(x * 4.3, z * 4.3 + 9) * 0.17

/** Old small craters along the high ground: how far along it by bearing, how far behind the coast, how high and how wide. */
const random = chance(2351)
const CONES = Array.from({ length: 24 }, (_, i) => {
  const b = 333 + i * 4.1 + random() * 3
  const d = coast(b) + 1700 + random() * 2600
  return { x: Math.sin(b * RAD) * d, z: -Math.cos(b * RAD) * d, high: 45 + random() * 85, wide: 230 + random() * 210 }
})

/** The mountain: its sides steepen to the top, which is a flat crater with a small cone at its left. */
function mountain(x: number, z: number): number {
  const [dx, dz] = [x - PX, z - PZ]
  const r = Math.hypot(dx, dz)
  const turn = Math.atan2(dz, dx)
  const gully = (rough(Math.cos(turn) * 7 + 20, Math.sin(turn) * 7 + 20) - 0.5) * smooth(250, 1300, r) * smooth(4200, 1500, r)
  const side = r < 230 ? 2283 + 8 * smooth(120, 220, r) : 2291 * Math.exp(-(r - 230) / 3150)
  // across the line of sight, so that the small cone stands at its left
  const [ax, az] = [Math.cos(PEAK.bearing * RAD), Math.sin(PEAK.bearing * RAD)]
  const small = Math.hypot(dx + ax * 95, dz + az * 95)
  return side * (1 + gully * 0.15) - 40 + 78 * Math.max(0, 1 - small / 115) ** 0.85
}

/** Metres above the sea at a bearing and so far off. */
export function heightOf(bearing: number, far: number): number {
  const shore = coast(bearing)
  const inland = far - shore
  if (inland <= 0) return -6
  /** Counted from the shore without its coves, or each of them would run up the hill as a fold. */
  const land = Math.max(0, far - shoreAt(bearing) + 120)
  const [x, z] = [Math.sin(bearing * RAD) * far, -Math.cos(bearing * RAD) * far]
  const n = rough(x / 1500 + 50, z / 1500 + 50) - 0.5
  const back = 3900 + 900 * Math.sin(bearing * 0.05)
  const high = crest(bearing)
  const ends = smooth(441, 424, bearing) * smooth(WEST, 309, bearing) ** 0.6
  const ridge = high * ends * (land < back ? Math.sin(Math.min(1, land / back) * Math.PI / 2) ** 1.25 : smooth(back + 5200, back, land)) * (1 + n * 0.5)
  const cone = mountain(x, z) * ends * smooth(0, 2600, land)
  let y = Math.max(ridge, cone) + 60 * ends * Math.exp(-Math.abs(ridge - cone) / 90)
  for (const { x: a, z: b, high: up, wide } of CONES) {
    const near = Math.hypot(x - a, z - b) / wide
    if (near < 1.4) y += up * Math.max(0, Math.min(1, 1.22 - near) - (near < 0.24 ? (0.24 - near) * 1.1 : 0))
  }
  // a low black cliff, and the land behind it
  return y * smooth(-100, 500, land) + (9 + 14 * noise(bearing * 2.2, 3)) * ends * smooth(0, 25, inland)
}

/** The side of it that is seen from the sea: whatever lies behind the mountain's top is left out. */
export function island(work: Work) {
  const { to, detail, whole } = work
  const step = detail.ground === 3 ? 1 : detail.ground === 2 ? 0.7 : 0.4
  const bearings: number[] = []
  for (let b = WEST; b < EAST; b += Math.abs(b - PEAK.bearing) < 1.4 ? Math.min(0.1, step / 4) : Math.abs(b - PEAK.bearing) < 9 ? step * 0.6 : step) bearings.push(b)
  const deep = detail.ground === 3 ? 14 : detail.ground === 2 ? 22 : 38
  const [position, normal, metres, index]: number[][] = [[], [], [], []]
  bearings.forEach((b, i) => {
    const shore = shoreAt(b)
    // the last row runs over the very top, so that every level has its true outline
    const near = Math.abs(b - PEAK.bearing) < 26
    const most = near ? Math.max(shore + 7000, PEAK.far * Math.cos((b - PEAK.bearing) * RAD)) : shore + 7000
    for (let j = 0; j <= deep; j++) {
      const t = j / deep
      const far = j < 2 ? coast(b) + [-5, 14][j] : shore + 150 + (most - shore) * ((j - 1) / (deep - 1)) ** 1.45
      const y = heightOf(b, far)
      position.push(Math.sin(b * RAD) * far, y, -Math.cos(b * RAD) * far)
      normal.push(...facing(b, Math.max(far, shore + 200)))
      metres.push(y, t)
      if (i && j) {
        const [p, q] = [(i - 1) * (deep + 1) + j - 1, i * (deep + 1) + j - 1]
        index.push(p, q, p + 1, q, q + 1, p + 1)
      }
    }
  })
  const shape = { position: values(position, 3), metres: values(metres, 2), normal: values(normal, 3) }
  to.add(shapeOf(shape, index), { name: 'island', frame: 'map', finish: 'island' })
  village(work, whole ? 300 : 110)
  collar(work)
}

/** The way the land faces at a spot, from its heights and not from the net over them, whose folds a low sun would show as bars of light. */
function facing(bearing: number, far: number): readonly [number, number, number] {
  const [aside, on] = [1.1, 90]
  const wide = 2 * aside * RAD * far
  const across = (heightOf(bearing + aside, far) - heightOf(bearing - aside, far)) / wide
  const away = (heightOf(bearing, far + on) - heightOf(bearing, far - on)) / (2 * on)
  const [s, c] = [Math.sin(bearing * RAD), Math.cos(bearing * RAD)]
  const long = Math.hypot(across, away, 1)
  return [(-away * s - across * c) / long, 1 / long, (away * c - across * s) / long]
}

/** White houses under orange roofs, in a chain along the road above the shore, and one village with its church. A few dots each, and a lamp in some. */
function village({ to }: Work, count: number) {
  const s = new Solid(4)
  s.box('speck', [-7, -6, -5], [7, 5.5, 5], '#dedbd2', 'b')
  s.face('speck', [[-7.6, 5.3, 5.6], [7.6, 5.3, 5.6], [7.6, 8.8, 0], [-7.6, 8.8, 0]], '#a8532f')
  s.face('speck', [[7.6, 5.3, -5.6], [-7.6, 5.3, -5.6], [-7.6, 8.8, 0], [7.6, 8.8, 0]], '#a8532f')
  for (const x of [7, -7]) s.face('speck', x > 0 ? [[x, 5.3, 5], [x, 5.3, -5], [x, 8.8, 0]] : [[x, 5.3, -5], [x, 5.3, 5], [x, 8.8, 0]], '#dedbd2')
  s.place = new Matrix4()
  const dots = new Solid(4)
  dots.box('glow', [-1.6, -1.2, -1.6], [1.6, 1.2, 1.6], '#ffcf8f')
  const pick = chance(1501)
  const stands: { at: [number, number, number]; turn: number; size: number | [number, number, number] }[] = []
  for (let i = 0; i < count; i++) {
    const crowded = i % 3 === 0
    const b = crowded ? 400 + (pick() + pick() - 1) * 3.2 : 318 + pick() * 112
    const far = coast(b) + (crowded ? 90 + pick() * 420 : 170 + pick() ** 2 * 700 + 60 * Math.sin(b))
    stands.push({ at: [Math.sin(b * RAD) * far, heightOf(b, far), -Math.cos(b * RAD) * far], turn: -b * RAD + (pick() - 0.5) * 1.4, size: 0.8 + pick() * 0.6 })
  }
  const church = coast(400) + 240
  stands.push({ at: [Math.sin(400 * RAD) * church, heightOf(400, church), -Math.cos(400 * RAD) * church], turn: -400 * RAD, size: [1.1, 2.2, 1.9] })
  s.raiseCrowd(to, 'village', stands, { casts: false, receives: false, frame: 'map' })
  dots.raiseCrowd(to, 'village lamps', stands.filter((_, i) => i % 2 === 0).map(({ at: [x, y, z] }) => ({ at: [x * 0.997, y + 3, z * 0.997] as [number, number, number] })), { casts: false, receives: false, frame: 'map' })
}

/** The flat white cloud that lies round the mountain between eleven and fifteen hundred metres, with the top clear above it. */
function collar({ to }: Work) {
  const [position, normal, metres, index]: number[][] = [[], [], [], []]
  const across = 32
  for (const [out, low, high, from, until] of [[2750, 1080, 1400, -74, 84], [2250, 1180, 1520, -62, 66]]) {
    for (let i = 0; i <= across; i++) for (const t of [0, 1]) {
      const a = (from + (until - from) * i / across) * RAD + (PEAK.bearing + 180) * RAD
      const r = out * (1 - t * 0.1)
      position.push(PX + Math.sin(a) * r, low + (high - low) * t, PZ - Math.cos(a) * r)
      normal.push(Math.sin(a) * 0.4, 0.9, -Math.cos(a) * 0.4)
      metres.push(i / across, t)
      if (i && t) {
        const k = position.length / 3 - 1
        index.push(k - 3, k - 2, k - 1, k - 2, k, k - 1)
      }
    }
  }
  to.add(shapeOf({ position: values(position, 3), normal: values(normal, 3), metres: values(metres, 2) }, index), { name: 'cloud', frame: 'map', finish: 'cloud' })
}
