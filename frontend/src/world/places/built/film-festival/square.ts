import { Faces, type Point, type Spot } from '../../kit/building/Faces'
import { Color, PlaneGeometry } from 'three'
import { shapeFrom } from '../../kit/building/classical'
import { alongLine } from '../../kit/land/rows'
import type { Stand } from '../../kit/parts'
import { chance } from '../../kit/random'
import { fromGeometry, shapeOf, values } from '../../kit/shape'
import type { Work } from '../kind'
import { CARPET, DARK, FILM_LAMPS, FLASHES, FOOT, FRONT, halfOf, HEAD, LANDING, LANES, LEFT, NEAR, PRESS, QUAY, RED, REST, RIGHT, road, ROAD_TURN, SMALL, STEEL, STEPS, WHITE } from './measures'
import { crowd, flashes, type Pose, post, type Somebody } from './people'

/** Where the garden begins, from the promenade to the road. */
export const GARDEN = 36
/** The stone floor of the square, up to the kerb and the garden. */
const PAVED: Spot[] = [[RIGHT, FRONT], [LEFT, FRONT], [-54, 2], road(GARDEN, LANES.near), road(-88, LANES.near), [75, -44], [67.6, -39.2], [45, -11.3]]

/** The middle of the carpet so far from the steps, and the way it runs: straight out, then round to the road. */
export function carpetAt(d: number): { at: Spot; turn: number } {
  const over = d - CARPET.straight
  if (over <= 0) return { at: [0, FOOT + d], turn: 0 }
  const R = 9 / CARPET.bend // it bends over nine metres
  const turn = Math.min(1, over / 9) * CARPET.bend
  const [u, v] = [R * (1 - Math.cos(turn)), FOOT + CARPET.straight + R * Math.sin(turn)]
  const left = Math.max(0, over - 9)
  return { at: [u + Math.sin(turn) * left, v + Math.cos(turn) * left], turn }
}
const LONG = CARPET.straight + CARPET.end
/** A spot beside the carpet: so far along it, and so far to the right of its middle as one looks at the steps. */
const beside = (d: number, aside: number): Spot => {
  const { at: [u, v], turn } = carpetAt(d)
  return [u + Math.cos(turn) * aside, v - Math.sin(turn) * aside]
}

function floor({ k, whole }: Work) {
  k.group = NEAR
  k.cap('stones', PAVED, 0.05, '#d6c8ae')
  k.cap('stones', [[LEFT, FRONT], [-50, -12], [-86, -12], road(60, -44), road(GARDEN, -44), [-54, 2]], 0.045, '#cfc1a7')
  const band = (a: Spot, b: Spot, wide = 0.8, y = 0.064) => {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    const [p, q] = [(b[0] - a[0]) / long * wide / 2, (b[1] - a[1]) / long * wide / 2]
    k.quad('stones', [a[0] - q, y, a[1] + p], [b[0] - q, y, b[1] + p], [b[0] + q, y, b[1] - p], [a[0] + q, y, a[1] - p], '#3d3f42', [[0, 0], [long, 0], [long, wide], [0, wide]])
  }
  for (const v of [13.2, 21.2, 29.2, 37.2]) {
    const left = -54 + (v - 2) * 1.07
    band([left, v], [-5.2, v])
    band([5.2, v], [Math.min(34, (67 - v) * 0.93), v])
  }
  for (const u of [-22, 22]) band([u, FRONT + 1], [u, 60 - Math.abs(u) * 1.3])
  // along the garden, steel plates with the shape of a hand in them
  band(road(GARDEN - 2.2, 41), road(GARDEN - 2.2, -24), 1.2)
  // the walks between the lawns
  for (const [s0, t0, s1, t1] of [[GARDEN, 2.6, 112, 7.4], [GARDEN, 7.4, GARDEN + 1.5, LANES.near], [GARDEN + 1.5, 39.6, 112, LANES.near], [70.6, 7.4, 74.4, 39.6], [70.6, -44, 74.4, 2.6], [GARDEN, -44, 47.4, 2.6], [47.4, -44, 70.6, -30.6], [74.4, -44, 112, -30.6]]) {
    const at = (s: number, t: number): Point => [road(s, t)[0], 0.05, road(s, t)[1]]
    k.quad('stones', at(s0, t0), at(s1, t0), at(s1, t1), at(s0, t1), '#d6c8ae')
  }
  if (!whole) return
  for (let t = -22; t < 41; t += 1.5) {
    const [u, v] = road(GARDEN - 2.2, t)
    const plate = (w: number, h: number, du: number, dv: number, y: number, colour: string) => k.quad('steel', [u + du - w, y, v + dv + h], [u + du + w, y, v + dv + h], [u + du + w, y, v + dv - h], [u + du - w, y, v + dv - h], colour)
    plate(0.2, 0.2, 0, 0, 0.074, STEEL)
    plate(0.045, 0.05, 0, 0.05, 0.08, '#5d6266')
    for (let i = 0; i < 4; i++) plate(0.009, 0.045 - Math.abs(i - 1.5) * 0.006, -0.036 + i * 0.024, -0.05, 0.08, '#5d6266')
    plate(0.03, 0.01, 0.07, 0.05, 0.08, '#5d6266')
  }
}

function carpet({ k }: Work) {
  k.group = NEAR
  const cuts = [...Array.from({ length: 19 }, (_, i) => i / 2), 22, CARPET.straight, ...Array.from({ length: 7 }, (_, i) => CARPET.straight + (i + 1) * 1.5), LONG]
  const y = CARPET.high
  for (let i = 0; i + 1 < cuts.length; i++) {
    const [a, b] = [cuts[i], cuts[i + 1]]
    const [p, q, r, s] = [beside(b, -halfOf(b)), beside(b, halfOf(b)), beside(a, halfOf(a)), beside(a, -halfOf(a))]
    const up = ([u, v]: Spot, h: number = y): Point => [u, h, v]
    k.quad('carpet', up(p), up(q), up(r), up(s), RED, [[-halfOf(b), b + 10], [halfOf(b), b + 10], [halfOf(a), a + 10], [-halfOf(a), a + 10]])
    k.quad('carpet', up(q, 0), up(r, 0), up(r), up(q), '#4d0610') // its edge
    k.quad('carpet', up(s, 0), up(p, 0), up(p), up(s), '#4d0610')
  }
}

/** A box, and doors of black tin that keep its light together. Its face looks the way v grows, and down. */
function filmLamp(k: Faces) {
  const tilt = 0.3
  const at = ([x, y, z]: Point): Point => [x, 5.7 + y * Math.cos(tilt) - z * Math.sin(tilt), z * Math.cos(tilt) + y * Math.sin(tilt)]
  const quad = (finish: string, a: Point, b: Point, c: Point, d: Point, colour: string) => k.quad(finish, at(a), at(b), at(c), at(d), colour)
  const [w, h, z0, z1] = [0.42, 0.4, -0.45, 0.3]
  quad('gloss', [w, -h, z0], [-w, -h, z0], [-w, h, z0], [w, h, z0], DARK)
  quad('gloss', [-w, -h, z0], [-w, -h, z1], [-w, h, z1], [-w, h, z0], DARK)
  quad('gloss', [w, -h, z1], [w, -h, z0], [w, h, z0], [w, h, z1], DARK)
  quad('gloss', [-w, h, z1], [w, h, z1], [w, h, z0], [-w, h, z0], DARK)
  quad('gloss', [-w, -h, z0], [w, -h, z0], [w, -h, z1], [-w, -h, z1], DARK)
  quad('burning', [-w * 0.9, -h * 0.9, z1 - 0.02], [w * 0.9, -h * 0.9, z1 - 0.02], [w * 0.9, h * 0.9, z1 - 0.02], [-w * 0.9, h * 0.9, z1 - 0.02], '#f4f6ff')
  const far = z1 + 0.42
  quad('gloss', [-w, h, z1], [w, h, z1], [w * 0.9, h + 0.24, far], [-w * 0.9, h + 0.24, far], '#22252a')
  quad('gloss', [-w, -h, z1], [w, -h, z1], [w * 0.9, -h - 0.24, far], [-w * 0.9, -h - 0.24, far], '#22252a')
  quad('gloss', [-w, -h, z1], [-w, h, z1], [-w - 0.26, h * 0.9, far], [-w - 0.26, -h * 0.9, far], '#22252a')
  quad('gloss', [w, -h, z1], [w, h, z1], [w + 0.26, h * 0.9, far], [w + 0.26, -h * 0.9, far], '#22252a')
  k.lathe('steel', 0, 0, [[0.045, 0.9], [0.045, 3.1], [0.034, 3.1], [0.034, 5.3]], '#8d9297', 6)
  for (const side of [-1, 1]) k.box('steel', [side * 0.47 - 0.02, 5.3, -0.05], [side * 0.47 + 0.02, 5.8, 0.05], '#8d9297', '')
  k.box('steel', [-0.49, 5.26, -0.05], [0.49, 5.32, 0.05], '#8d9297', '')
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * Math.PI * 2 + 0.5
    const [x, z] = [Math.sin(a), Math.cos(a)]
    for (const [r0, y0, r1, y1] of [[0.95, 0.03, 0.03, 1.5], [0.5, 0.75, 0.03, 0.9]]) {
      const p = (r: number, y: number, e: number): Point => [x * r + z * e, y, z * r - x * e]
      k.quad('gloss', p(r0, y0, -0.02), p(r0, y0, 0.02), p(r1, y1, 0.02), p(r1, y1, -0.02), '#8d9297')
      k.quad('gloss', [x * r0, y0 - 0.02, z * r0], [x * r0, y0 + 0.02, z * r0], [x * r1, y1 + 0.02, z * r1], [x * r1, y1 - 0.02, z * r1], '#8d9297')
    }
  }
  for (let i = 0; i < 3; i++) { // bags of sand on its feet
    const a = i / 3 * Math.PI * 2 + 0.5
    k.box('gloss', [Math.sin(a) * 0.72 - 0.17, 0.04, Math.cos(a) * 0.72 - 0.12], [Math.sin(a) * 0.72 + 0.17, 0.2, Math.cos(a) * 0.72 + 0.12], '#2a2c30')
  }
}

/** One of the blue chairs that stand along the sea here. */
export function blueChair(k: Faces) {
  const BLUE = '#2f6fb3'
  const box = (a: Point, b: Point) => k.box('gloss', a, b, BLUE, '')
  for (let i = 0; i < 5; i++) box([-0.28, 0.43, -0.24 + i * 0.1], [0.28, 0.455, -0.17 + i * 0.1])
  for (let i = 0; i < 4; i++) box([-0.28, 0.56 + i * 0.11, -0.31 - i * 0.03], [0.28, 0.64 + i * 0.11, -0.285 - i * 0.03])
  for (const x of [-0.3, 0.27]) {
    box([x, 0, 0.2], [x + 0.03, 0.66, 0.235])
    box([x, 0, -0.33], [x + 0.03, 0.98, -0.295])
    box([x - 0.01, 0.64, -0.3], [x + 0.04, 0.67, 0.24])
  }
}

/** Where the blue chairs stand: nine that look out to sea, and seven beside the lawns. */
export const CHAIRS = 16
export const chairAt = (i: number): { at: Spot; turn: number } => (i < 9 ? { at: road(54 + i * 3.1 + (i % 3) * 0.5, -40.5), turn: ROAD_TURN - Math.PI / 2 + Math.sin(i * 7) * 0.3 } : { at: road(GARDEN + 9 + (i - 9) * 2.4, 5 + Math.sin(i * 3) * 0.4), turn: ROAD_TURN - Math.PI / 2 + Math.sin(i * 5) * 0.5 })

/** The chair of whoever directs, with a clapperboard leaning on it. */
function foldingChair(k: Faces) {
  const [WOOD, CLOTH] = ['#8a5f3a', '#1d2542']
  const bar = ([x0, y0]: Spot, [x1, y1]: Spot, z: number) => {
    k.quad('gloss', [x0 - 0.02, y0, z], [x0 + 0.02, y0, z], [x1 + 0.02, y1, z], [x1 - 0.02, y1, z], WOOD)
    k.quad('gloss', [x0, y0, z - 0.02], [x0, y0, z + 0.02], [x1, y1, z + 0.02], [x1, y1, z - 0.02], WOOD)
  }
  for (const z of [-0.2, 0.2]) {
    bar([-0.27, 0], [0.27, 0.46], z)
    bar([0.27, 0], [-0.27, 0.46], z)
  }
  k.box('canvas', [-0.27, 0.46, -0.21], [0.27, 0.48, 0.21], CLOTH, '')
  for (const x of [-0.29, 0.29]) {
    for (const z of [-0.21, 0.19]) k.box('gloss', [x - 0.015, 0.44, z], [x + 0.015, z < 0 ? 0.94 : 0.68, z + 0.03], WOOD, '')
    k.box('gloss', [x - 0.03, 0.68, -0.24], [x + 0.03, 0.7, 0.24], WOOD, '')
  }
  k.box('canvas', [-0.29, 0.72, -0.215], [0.29, 0.92, -0.2], CLOTH, '')
  const tip = (x: number, y: number, z = 0): Point => [x, y * 0.95, 0.44 - y * 0.3 + z]
  k.quad('gloss', tip(-0.2, 0.01), tip(0.2, 0.01), tip(0.2, 0.3), tip(-0.2, 0.3), '#17181b')
  for (const y of [0.1, 0.19]) k.quad('gloss', tip(-0.18, y, 0.004), tip(0.18, y, 0.004), tip(0.18, y + 0.008, 0.004), tip(-0.18, y + 0.008, 0.004), '#e6e4de')
  for (let i = 0; i < 8; i++) k.quad('gloss', tip(-0.2 + i * 0.05, 0.3 + i * 0.008, 0.005), tip(-0.15 + i * 0.05, 0.308 + i * 0.008, 0.005), tip(-0.15 + i * 0.05, 0.358 + i * 0.008, 0.005), tip(-0.2 + i * 0.05, 0.35 + i * 0.008, 0.005), i % 2 ? '#17181b' : '#e6e4de')
}

/** A film camera on three legs. */
function filmCamera(k: Faces) {
  k.box('gloss', [-0.12, 1.42, -0.32], [0.12, 1.68, 0.2], '#1b1d21', '')
  k.box('gloss', [-0.09, 1.68, -0.26], [0.09, 1.9, 0.1], '#24272c', '')
  k.box('gloss', [-0.07, 1.47, 0.2], [0.07, 1.62, 0.46], '#101113', '')
  k.box('gloss', [-0.14, 1.42, 0.46], [0.14, 1.68, 0.5], '#101113', '')
  k.box('gloss', [-0.08, 1.3, -0.1], [0.08, 1.42, 0.1], '#3a3e44', '')
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * Math.PI * 2 + 0.3
    const [x, z] = [Math.sin(a), Math.cos(a)]
    for (const e of [-0.06, 0.06]) k.quad('gloss', [x * 0.6 + z * (e - 0.018), 0, z * 0.6 - x * (e - 0.018)], [x * 0.6 + z * (e + 0.018), 0, z * 0.6 - x * (e + 0.018)], [x * 0.05 + z * (e * 0.6 + 0.018), 1.32, z * 0.05 - x * (e * 0.6 + 0.018)], [x * 0.05 + z * (e * 0.6 - 0.018), 1.32, z * 0.05 - x * (e * 0.6 - 0.018)], '#4a4f55')
  }
}

/** Draws something that stands in one or two spots straight into the rest of what is built, turned as it stands, so that it costs no going of its own. */
class Stamp extends Faces {
  constructor(private readonly onto: Faces, private readonly stand: Stand) { super(() => 0) }

  private put = ([x, y, z]: Point): Point => {
    const { at: [u, h, v], turn = 0, size = 1 } = this.stand
    const [a, b, c] = typeof size === 'number' ? [size, size, size] : size
    const [s, t] = [Math.sin(turn), Math.cos(turn)]
    return [u + x * a * t + z * c * s, h + y * b, v + z * c * t - x * a * s]
  }

  override quad(finish: string, a: Point, b: Point, c: Point, d: Point, colour: string, metres?: readonly Spot[]) {
    this.onto.quad(finish, this.put(a), this.put(b), this.put(c), this.put(d), colour, metres)
  }

  override tri(finish: string, a: Point, b: Point, c: Point, colour: string) {
    this.onto.tri(finish, this.put(a), this.put(b), this.put(c), colour)
  }
}
export const stamp = (k: Faces, draw: (k: Faces) => void, stands: readonly Stand[]) => { for (const stand of stands) draw(new Stamp(k, stand)) }

/** Sets down many of what somebody draws, a crowd for each of its finishes. */
export function many({ to }: Work, name: string, draw: (k: Faces) => void, stands: Stand[], group = 'own') {
  for (const { finish, shape } of shapeFrom(draw)) to.crowd(to.shape(`${name} ${finish}`, () => shape), stands, { name: `${group} ${name}`, frame: 'building', finish, casts: finish !== 'burning', receives: true })
}

/** A patch of soft shade or light on level ground: a middle or a foot, half its breadth, how long it is, which way it runs, and how strong. Below nought it is round. */
interface Patch { at: Point; half: number; long: number; turn?: number; strong: number; colour?: readonly [number, number, number] }
export function patches({ to }: Work, name: string, finish: string, all: readonly Patch[]) {
  const [position, across, color]: number[][] = [[], [], []]
  for (const { at: [u, y, v], half, long, turn = 0, strong, colour = [0, 0, 0] } of all) {
    const [s, c] = [Math.sin(turn), Math.cos(turn)]
    const from = strong < 0 || finish === 'pooled' ? -long / 2 : 0
    for (const [p, q] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) {
      const [x, z] = [p * half, from + (1 - q) * long]
      const along = 1 - q
      position.push(u + x * c + z * s, y, v + z * c - x * s)
      across.push(p, along, strong)
      color.push(...colour)
    }
  }
  if (all.length) to.add(shapeOf({ position: values(position, 3), across: values(across, 3), ...(finish === 'pooled' && { color: values(color, 3) }) }), { name, frame: 'building', finish })
}

/** The shade of whoever stands in the square: close about their feet, and away from the two film lamps that light them most. */
function shades(work: Work, people: readonly Somebody[]) {
  const all: Patch[] = []
  for (const { at: [u, v], y, who, pose } of people) {
    const gown = who === 'gown'
    const stairs = v < FOOT && y > 0.1 // no wider than a tread there
    all.push({ at: [u, y + 0.006, v], half: gown ? 0.5 : 0.42, long: stairs ? 0.5 : gown ? 1 : 0.8, strong: gown ? -0.85 : -0.75 })
    if (stairs || y > 0.1) continue
    const tall = pose === 'kneel' ? 1.3 : 1.75
    const lit = FILM_LAMPS.map(({ at, high, on, power }) => {
      const [p, q] = [u - at[0], v - at[1]]
      const far = Math.hypot(p, q)
      const [a, b] = [on[0] - at[0], on[2] - at[1]]
      const cone = (p * a + q * b) / (far * Math.hypot(a, b) || 1)
      return { strong: cone > 0.6 ? power / (far * far + 60) * Math.min(1, (cone - 0.6) * 4) : 0, long: tall * far / (high - tall), turn: Math.atan2(p, q) }
    }).sort((a, b) => b.strong - a.strong).slice(0, work.whole ? 3 : 2)
    for (const { strong, long, turn } of lit) if (strong > 0.25) all.push({ at: [u - Math.sin(turn) * 0.15, y + 0.004, v - Math.cos(turn) * 0.15], half: gown ? 0.42 : 0.34, long: Math.min(5, long + 0.3), turn, strong: Math.min(0.62, 0.22 + strong * 0.25) })
  }
  patches(work, 'garden things shade', 'shade', all)
}

/** Those on the carpet whom the press wants, the first most of all. */
const STARS: Spot[] = [[0.2, 2.6], [1.8, 21.4], [-2.6, 12.7], [3.2, 15.8], [-3.4, 18.4], [2.6, 4.2]]

/** Lights that have no more to them than their glare. */
export const glares = ({ to }: Work, stands: Stand[]) => to.crowd(to.shape('glare', () => fromGeometry(new PlaneGeometry(2, 2), ['position'])), stands, { name: 'own glare', frame: 'building', finish: 'glare' })

/** Ropes on posts, the banks of the press, lamps on tall stands, and a corner with a folding chair. */
function press(work: Work) {
  const { k, to, whole, detail } = work
  const random = chance(1946)
  const people: Somebody[] = []
  const lit: Point[] = []
  k.group = NEAR
  const { from, to: end, near, deep, tier, tiers } = PRESS
  for (const side of [-1, 1]) for (let row = 0; row < tiers; row++) {
    const a = side * (near + row * deep)
    const b = side * (near + (row + 1) * deep)
    const last = side < 0 ? end - 11 : end
    k.box('painted', [Math.min(a, b), 0, from], [Math.max(a, b), (row + 1) * tier, last], '#17181b')
    k.box('steel', [Math.min(a, a + side * 0.05), (row + 1) * tier - 0.04, from], [Math.max(a, a + side * 0.05), (row + 1) * tier + 0.012, last], '#6e7378')
    const every = whole ? 1.32 : detail.shadows ? 2 : 4.4
    for (let v = from + 0.6 + row * 0.3; v < last - 0.3; v += every * (0.85 + random() * 0.4)) {
      if (random() < 0.1) continue
      const u = side * (near + (row + 0.42) * deep)
      // each has somebody in mind, and now and then one of them turns to a neighbour
      const star = STARS[Math.floor(random() ** 1.5 * STARS.length)]
      const talks = random() < 0.13
      const eyes: Spot = talks ? [u + (random() - 0.5) * 2, v + (random() < 0.5 ? -1 : 1)] : star
      const towards = talks ? Math.atan2(-side * 1.2, eyes[1] - v) : Math.atan2(star[0] - u, star[1] - v) + (random() - 0.5) * 0.3
      const pose: Pose = talks ? (random() < 0.5 ? 'talk' : 'pocket') : row === 0 && random() < 0.3 ? 'kneel' : (['camera', 'camera', 'lean', 'high', 'camera', 'rest', 'lean'] as const)[Math.floor(random() * 7)]
      const y = (row + 1) * tier + (row === 2 && random() < 0.3 ? 0.35 : 0)
      const shoots = pose === 'camera' || pose === 'high' || pose === 'lean' || pose === 'kneel'
      people.push({ at: [u, v], y, turn: towards, who: random() < (shoots ? 0.1 : 0.4) ? 'gown' : 'press', pose: pose === 'kneel' ? 'kneel' : pose, eyes })
      if (y > (row + 1) * tier + 0.1) k.box('steel', [u - 0.22, (row + 1) * tier, v - 0.2], [u + 0.22, y, v + 0.2], '#9a9fa3')
      if (shoots) lit.push([u + Math.sin(towards) * 0.3, y + (pose === 'high' ? 2.05 : pose === 'kneel' ? 1.3 : 1.74), v + Math.cos(towards) * 0.3])
    }
  }
  // the ropes hang a little between their posts
  k.group = SMALL
  const posts: Stand[] = []
  const gap = whole || detail.shadows ? 2 : 4.4
  for (const side of [-1, 1]) for (let d = 3.6; d < CARPET.straight; d += gap) {
    const [a, b] = [beside(d, side * (halfOf(d) + 0.75)), beside(d + gap, side * (halfOf(d + gap) + 0.75))]
    posts.push({ at: [a[0], 0.05, a[1]] })
    if (d + gap >= CARPET.straight) continue
    const at = (t: number, y: number): Point => [a[0] + (b[0] - a[0]) * t, 0.96 - 0.56 * t * (1 - t) + y, a[1] + (b[1] - a[1]) * t]
    const N = whole ? 6 : 3
    for (let i = 0; i < N; i++) for (const [e, f] of [[-0.018, 0.018], [0.018, -0.018]]) {
      const [p, q, r, s] = [at(i / N, e), at((i + 1) / N, e), at((i + 1) / N, f), at(i / N, f)]
      k.quad('painted', p, q, r, s, '#1d2542')
    }
  }
  to.crowd(to.shape('rope post', () => post(whole ? 6 : 4)), posts, { name: 'garden things posts', frame: 'building', finish: 'skin', casts: true, receives: true })
  const lamps = FILM_LAMPS.map(({ at: [u, v], high, on }) => ({ at: [u, 0.05, v] as Point, turn: Math.atan2(on[0] - u, on[2] - v), size: [1, high / 5.7, 1] as const }))
  many(work, 'film lamp', filmLamp, whole || detail.shadows ? lamps : lamps.slice(0, 6))
  glares(work, lamps.map(({ at: [u, , v], turn }, i) => ({ at: [u, FILM_LAMPS[i].high, v], turn, colour: new Color('#eaf3ff') })))

  const [chair, camera] = [[-6.4, 33.2], [-7.7, 31.6]] as const
  stamp(k, foldingChair, [{ at: [chair[0], 0.05, chair[1]], turn: 2.5 }])
  stamp(k, filmCamera, [{ at: [camera[0], 0.05, camera[1]], turn: 2.75 }])
  people.push({ at: [camera[0] - 0.1, camera[1] + 0.62], y: 0.05, turn: 2.8, who: 'press', pose: 'lead', tone: 3 }, { at: [-8.9, 32.6], y: 0.05, turn: 2.2, who: 'press', pose: 'pocket', tone: 6, eyes: [0, 20] })

  // those on the steps, and those who wait for them
  const yAt = (v: number) => {
    let y = LANDING
    let edge = HEAD
    for (let i = STEPS.count - 1; i >= 1 && v > edge; i--) {
      y = i * STEPS.rise
      edge += STEPS.tread * (REST.includes(i) ? 2 : 1)
    }
    return v > FOOT ? CARPET.high : y
  }
  const up = (u: number, v: number, turn: number, who: Somebody['who'], pose: Pose = 'rest', eyes?: Spot, tone?: number): Somebody => ({ at: [u, v], y: yAt(v), turn, who, pose, eyes, tone })
  const back = Math.PI
  /** Two who go arm in arm, he on the right of her unless `swapped`. */
  const pair = (u: number, v: number, turn: number, tones: readonly [number, number], { climb = false, train = false, swapped = false, apart = 0.27 } = {}): Somebody[] => {
    const [c, s, way] = [Math.cos(turn) * apart, Math.sin(turn) * apart, swapped ? -1 : 1]
    const [him, her]: Spot[] = [[u - c * way, v + s * way], [u + c * way, v - s * way]]
    return [up(...him, turn + 0.1 * way, 'guest', climb ? 'lead' : 'pocket', her, tones[0]), { ...up(...her, turn - 0.12 * way, 'gown', climb ? 'held' : 'clutch', him, tones[1]), train }]
  }
  people.push(
    // the party that one arrives with: two pairs on their way up, and one who has turned round to wave
    ...pair(0.15, 2.15, back, [30, 38], { climb: true, apart: 0.3 }), ...pair(2.65, 4.05, back - 0.35, [47, 12], { climb: true, swapped: true, apart: 0.3 }), up(-2.15, 4.5, 0.5, 'guest', 'wave', [-7, 20], 15),
    ...[-5.4, 5.3].flatMap((u, i) => [up(u * 1.02, 5.3, -Math.sign(u) * 1.25, 'usher', 'clasp', [0, 9], 24 + i), up(u * 0.98, 0.6, -Math.sign(u) * 1.3, 'usher', 'clasp', [0, 3], 31 + i)]),
    ...pair(1.75, 21.4, back + 0.05, [60, 74], { train: true }),
  )
  if (whole) people.push(
    ...pair(-2.9, -0.5, back - 0.2, [9, 41]), up(2.3, -3.9, 0.9, 'guest', 'talk', [3.3, -3.4], 2), up(3.35, -3.3, -1.9, 'gown', 'clutch', [2.3, -3.9], 57), up(-4.5, -4.7, 1.1, 'guest', 'pocket', [-3.6, -4.3], 18), up(-3.55, -4.2, -2, 'gown', 'clasp', [-4.5, -4.7], 26),
    ...pair(-2.6, 12.7, back + 0.15, [21, 66], { train: true }), up(3.3, 15.6, back + 1, 'gown', 'wave', [7.6, 18], 72), up(2.5, 16.4, back + 0.6, 'guest', 'pocket', [3.3, 15.6], 50),
    up(-3.7, 18.6, back - 0.9, 'guest', 'wave', [-7.5, 20], 32), up(-2.9, 17.9, back - 0.2, 'gown', 'clutch', [-3.7, 18.6], 44), ...pair(0.95, 47.3, back + 0.4, [4, 92]), ...pair(7.2, 55.3, back + 0.45, [8, 22]),
  )
  // the public behind white barriers at the road
  k.group = SMALL
  for (const [s0, s1] of [[6, 33], [-62, -15]]) {
    alongLine(k, 'railing', [...road(s0, 41.4), ...road(s1, 41.4)], () => 0.05, { high: 1.1, thick: 0.05, colour: '#e4e5e3', foot: 0, step: 4 })
    if (whole) for (let s = s0 + 1; s < s1; s += 1.1 + random() * 2.6) {
      const at = road(s, 42.3 + random() * 0.8)
      people.push({ at, y: 0.05, turn: Math.atan2(-at[0], 4 - at[1]), who: 'public', pose: (['high', 'wave', 'rest', 'clasp', 'pocket', 'talk'] as const)[Math.floor(random() * 6)], eyes: [0, 10] })
    }
  }
  if (whole) for (const [u, v, n] of [[-20, 9, 3], [-34, 27, 2], [18, 8, 3], [25, 14, 2], [36, 22, 3], [-15, 42, 3], [50, 6, 2]]) for (let i = 0; i < n; i++) {
    const a = i / n * 6.28 + u
    people.push({ at: [u + Math.sin(a) * 0.58, v + Math.cos(a) * 0.58], y: 0.05, turn: a + Math.PI + (random() - 0.5) * 0.7, who: i % 2 ? 'gown' : 'guest', pose: (['talk', 'clutch', 'pocket'] as const)[i], eyes: [u - Math.sin(a) * 0.4, v - Math.cos(a) * 0.4] })
  }
  if (whole) for (const [u, v, turn, who, pose, tone] of [[10.5, -149.2, 2.6, 'guest', 'pocket', 33], [11.3, -148.9, 2.75, 'gown', 'clutch', 24], [-9.5, -160.2, 1.1, 'public', 'talk', 40], [-8.7, -159.6, -2.1, 'public', 'rest', 87], [33, -134, -1.2, 'guest', 'walk', 75], [33.3, -133.1, -1.2, 'gown', 'clasp', 46]] as const) { // and some by the old harbour
    people.push({ at: [u, v], y: QUAY + 0.03, turn, who, pose, tone })
  }
  for (const [i, tone] of [[9, 7], [10, 64], [12, 33]]) { // three who sit in the garden and talk
    const { at: [u, v], turn } = chairAt(i)
    people.push({ at: [u - Math.sin(turn) * 0.1, v - Math.cos(turn) * 0.1], y: 0.05, turn, who: i === 10 ? 'public' : 'guest', pose: 'sit', tone, eyes: chairAt(i === 9 ? 10 : 9).at })
  }
  crowd(work, people)
  shades(work, people)
  if (detail.shadows) flashes(work, lit.filter((_, i) => i % Math.max(1, Math.floor(lit.length / FLASHES)) === 0).slice(0, FLASHES))
}

/** Arches of white tube with a clear skin over the far end of the carpet, where guests leave their cars, and a row of lamps before them. */
function roof({ k }: Work) {
  const [from, to, bays, wide, low, high] = [37.5, 55, 6, 8, 5, 8]
  const N = 12
  const at = (bay: number, i: number, lift = 0): Point => {
    const t = i / N * 2 - 1
    const [u, v] = beside(from + (to - from) * bay / bays, t * wide)
    return [u, low + (high - low) * Math.sqrt(1 - t * t * 0.999) + lift, v]
  }
  k.group = SMALL
  const tube = (a: Point, b: Point, r = 0.05) => {
    const level = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1
    const [p, q] = [(b[2] - a[2]) / level * r, -(b[0] - a[0]) / level * r]
    const steep = level < 0.1
    for (const way of [1, -1]) {
      k.quad('gloss', [a[0] - p * way, a[1], a[2] - q * way], [b[0] - p * way, b[1], b[2] - q * way], [b[0] + p * way, b[1], b[2] + q * way], [a[0] + p * way, a[1], a[2] + q * way], WHITE)
      if (!steep) k.quad('gloss', [a[0], a[1] - r * way, a[2]], [b[0], b[1] - r * way, b[2]], [b[0], b[1] + r * way, b[2]], [a[0], a[1] + r * way, a[2]], WHITE)
    }
  }
  for (let bay = 0; bay <= bays; bay++) {
    for (let i = 0; i < N; i++) tube(at(bay, i), at(bay, i + 1))
    for (const i of [0, N]) {
      const [u, y, v] = at(bay, i)
      k.box('gloss', [u - 0.06, 0, v - 0.06], [u + 0.06, y, v + 0.06], WHITE)
    }
    if (bay === bays) continue
    for (const i of [0, 3, 6, 9, N]) tube(at(bay, i), at(bay + 1, i), 0.035)
    for (let i = 0; i < N; i++) k.quad('glassroof', at(bay, i, 0.05), at(bay + 1, i, 0.05), at(bay + 1, i + 1, 0.05), at(bay, i + 1, 0.05), '#ffffff')
  }
  for (const bay of [0, bays]) for (let i = 1; i < N; i++) {
    const [u, y, v] = at(bay, i)
    k.box('burning', [u - 0.14, y - 0.36, v - 0.14], [u + 0.14, y - 0.1, v + 0.14], '#fff4e2', '')
  }
}

export function square(work: Work) {
  floor(work)
  carpet(work)
  press(work)
  if (work.detail.corners) roof(work)
}
