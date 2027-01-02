import { Color } from 'three'
import type { Point, Spot } from '../../kit/building/Faces'
import { alongLine } from '../../kit/land/rows'
import type { Pen } from '../../kit/land/plan'
import { NATURE } from '../../kit/plants/kinds'
import type { Kind } from '../../kit/plants/kinds'
import { chance } from '../../kit/random'
import { shapeOf, values } from '../../kit/shape'
import { shade } from '../../plain/paint'
import { oval, rect } from '../curves'
import type { Work } from '../kind'
import { bicycles, type Parked } from './bicycle'
import { anybody, type Somebody, setPeople } from './figures'
import { avenueAt, COURT, GARDEN, innerAt, LONG, DEEP, STREET } from './measures'
import { BLOCKS } from './neighbours'
import { rod, turnedBox } from './parts'

// The ground round the court: meadow with daisies, a ditch with reeds, the street before the plot, the avenue beside it, and the trees along both.

const [KERB_IN, KERB_OUT] = [STREET.v - STREET.half, STREET.v + STREET.half]
/** The path from the court over the street, where the road is raised to it. */
const CROSSING = { half: 4.6, to: 97 }
/** How far on either side of the way to the door the street is laid with setts, level with the court, and given to whoever walks. */
const SHARED = { from: -23, to: 27 }
/** The crescent pool behind the building. */
export const LAKE: Spot = [3, -112]
const lake = (more = 0) => [...oval(LAKE, 23 + more, 16 + more, -100, 100, 18), ...oval([LAKE[0], LAKE[1] + 15 - more], 17, 13.5 - more, 72, -72, 10)]

/** The leaves of the first of May are lighter than those of summer. */
const MAY = new Color(1.45, 1.5, 1)
/** A way that leaves one spot, leans towards another and ends at a third. */
const bend = ([a, b]: Spot, [c, d]: Spot, [e, f]: Spot, steps = 12): Spot[] => Array.from({ length: steps + 1 }, (_, i): Spot => {
  const [t, s] = [i / steps, 1 - i / steps]
  return [a * s * s + 2 * c * s * t + e * t * t, b * s * s + 2 * d * s * t + f * t * t]
})
/** Ways through the meadow behind the plot and beside it. */
const PATHS: readonly (readonly Spot[])[] = [
  bend([0, -32], [-2, -94], [avenueAt(-118) + 12, -118]), bend([35, -6], [84, -10], [170, -66]), oval(LAKE, 31, 24, -125, 125, 14),
  bend([35, 20], [98, 22], [104, KERB_IN]), bend([84, -19], [62, -56], [33, -100]),
]
/** So many spots of chance to the east and the north of the building, in rings about it, none near another or on a path. */
function scattered(count: number, seed: number, apart: number): Spot[] {
  const random = chance(seed)
  const spots: Spot[] = []
  for (let i = 0; i < 900 && spots.length < count; i++) {
    const [turn, far] = [0.95 + random() * 2.3, 62 + random() * 100]
    const [u, v] = [Math.sin(turn) * far, Math.cos(turn) * far]
    if (v > 64 || v < -136 || Math.hypot(u - LAKE[0], v - LAKE[1]) < 42 || onPath(u, v, 7) || spots.some(([a, b]) => Math.hypot(a - u, b - v) < apart)) continue
    spots.push([u, v])
  }
  return spots
}
const onPath = (u: number, v: number, near: number) => PATHS.some((path) => path.some(([a, b], i) => {
  const [c, d] = path[Math.min(path.length - 1, i + 1)]
  return [0, 0.25, 0.5, 0.75].some((t) => Math.hypot(a + (c - a) * t - u, b + (d - b) * t - v) < near)
}))
interface Tree { kind: Kind; u: number; v: number; high: number; ring: 0 | 1 | 2 | 3 }

function trees({ plant, detail }: Work) {
  const random = chance(1869)
  const list: Tree[] = []
  const many = detail.garden === 'whole'
  // birch, hornbeam and field maple in rows on both sides of the court
  for (const side of [-1, 1]) for (const [row, u] of [36.5, 44].entries()) for (let i = 0; i < 5; i++) {
    const v = 33 + i * 8.6 + row * 3
    if (side > 0 && row === 0 && v < 50) continue // the bicycles
    list.push({ kind: (i + row) % 3 === 0 ? 'birch' : 'broad', u: side * (u + random()), v, high: 6.4 + random() * 2.6, ring: row ? 1 : i > 2 ? 3 : 2 })
  }
  for (const [u, v, high] of [[12.5, 47.5, 6.4], [25.5, 44.5, 6], [16.2, 56.4, 6.6], [-13, 45, 6.2]] as const) list.push({ kind: 'birch', u, v, high, ring: 3 })
  for (const side of [-1, 1]) for (let i = 0; i < 6; i++) list.push({ kind: 'broad', u: side * (46 + random() * 3), v: 18 - i * 12 + random() * 3, high: 7 + random() * 2, ring: 1 })
  for (const [u, v, high] of [[-25, -44, 7.4], [-20, -49, 6.2], [-29, -50, 8], [24, -45, 7], [29, -50, 8.2], [19, -50, 6.4], [11, -62, 7.6], [-9, -64, 7]] as const) list.push({ kind: 'birch', u, v, high, ring: 2 }) // and on the lawn behind
  // young planes along the avenue
  for (let v = -250; v < 250; v += many ? 11 : 16) for (const out of [-9.5, 9.5]) {
    if (Math.abs(v - STREET.v) < 12) continue
    list.push({ kind: 'broad', u: avenueAt(v) + out, v: v + random(), high: 6.4 + random() * 1.4, ring: Math.abs(v) < 130 ? 1 : 0 })
  }
  for (let u = -66; u < 190; u += many ? 13 : 19) if (Math.abs(u) > 12) list.push({ kind: 'broad', u: u + random() * 2, v: KERB_OUT + 6.4, high: 6 + random() * 2, ring: 1 }) // and along the street
  // willows round the crescent pool, and what screens the car park and the field to the east
  for (let i = 0; i < 9; i++) {
    const a = -1.9 + i * 0.47
    list.push({ kind: 'olive', u: LAKE[0] + Math.sin(a) * 29, v: LAKE[1] - Math.cos(a) * -2 - Math.cos(a) * 22, high: 7 + random() * 2, ring: 1 })
  }
  for (const [n, [gu, gv]] of scattered(13, 71, 27).entries()) {
    const count = 6 + n % 4
    for (let i = 0; i < count * (many ? 1 : 0.5); i++) {
      const [a, r] = [i * 2.4, 2 + Math.sqrt(i) * 4.4]
      const [u, v] = [gu + Math.sin(a) * r, gv + Math.cos(a) * r * 0.8]
      if (!onPath(u, v, 3.5)) list.push({ kind: (i + count) % 4 === 0 ? 'birch' : 'broad', u, v, high: 6.5 + random() * 5.5, ring: many && Math.hypot(gu, gv) < 100 ? 1 : 0 })
    }
  }
  if (many) BLOCKS.forEach(({ at, wide, deep, way = 0 }, i) => turnedBox(at, wide + 20, deep + 18, way).forEach(([u, v], j) => { // and two at the corners of every neighbour
    if ((i + j) % 2 === 0 && v > 104 || u < -100) list.push({ kind: j % 2 ? 'birch' : 'broad', u: u + random() * 4, v: v + random() * 4, high: 7 + random() * 5, ring: 0 })
  }))
  for (let i = 0; i < (many ? 40 : 14); i++) list.push({ kind: 'broad', u: -24 + random() * 150, v: -142 - random() * 22, high: 8 + random() * 5, ring: 0 })
  const of = new Map<string, Tree[]>()
  for (const tree of list) of.set(`${tree.kind} ${tree.ring}`, [...(of.get(`${tree.kind} ${tree.ring}`) ?? []), tree])
  for (const those of of.values()) {
    const { kind, ring } = those[0]
    plant(kind, those.map(({ u, v, high }) => ({ at: [u, v], high, wide: high * NATURE[kind].wide * (0.9 + random() * 0.2), tint: MAY.clone().multiplyScalar(0.85 + random() * 0.35) })), ring)
  }
}

/** Four daisies on their stalks. */
function daisies() {
  const [position, normal, metres, color]: number[][] = [[], [], [], []]
  const own = chance(4)
  const corner = (x: number, y: number, z: number, [r, g, b]: readonly number[], up = 1) => {
    position.push(x, y, z)
    normal.push(0, 1, 0)
    metres.push(0, up)
    color.push(r, g, b)
  }
  for (let i = 0; i < 4; i++) {
    const [x, z, h, t] = [(own() - 0.5) * 0.7, (own() - 0.5) * 0.7, 0.34 + own() * 0.2, own() * 6.3]
    for (const [s, y] of [[-1, 0], [1, 0], [0, h]]) corner(x + s * 0.007, y, z, [0.1, 0.16, 0.04], y)
    const lean = (a: number, r: number) => [x + Math.sin(a) * r, h + Math.sin(a + t) * r * 0.5, z + Math.cos(a) * r] as const
    for (const [r, lift, tone] of [[0.05, 0, [0.86, 0.85, 0.78]], [0.017, 0.006, [0.75, 0.42, 0.02]]] as const) for (let n = 0; n < 6; n++) {
      const [[a, b, c], [d, e, f]] = [lean(n / 6 * 6.2832, r), lean((n + 1) / 6 * 6.2832, r)]
      corner(x, h + lift, z, tone)
      corner(a, b + lift, c, tone)
      corner(d, e + lift, f, tone)
    }
  }
  return shapeOf({ position: values(position, 3), normal: values(normal, 3), metres: values(metres, 2), color: values(color, 3) })
}

/** Clumps of grass blades: a few long ones that lean outwards, by the thousand near whoever arrives. */
function meadow({ k, to, at, whole, detail }: Work) {
  const random = chance(404)
  const clump = (blades: number, high: number) => () => {
    const [position, normal, metres, color]: number[][] = [[], [], [], []]
    const own = chance(blades)
    for (let i = 0; i < blades; i++) {
      const [a, lean, h, w] = [own() * 6.3, 0.15 + own() * 0.45, high * (0.55 + own() * 0.45), 0.012 + own() * 0.01]
      const [x, z, du, dv] = [(own() - 0.5) * 0.5, (own() - 0.5) * 0.5, Math.sin(a), Math.cos(a)]
      for (const [s, t] of [[-1, 0], [1, 0], [0, 1]]) {
        position.push(x + dv * w * s + du * lean * h * t, h * t, z - du * w * s + dv * lean * h * t)
        normal.push(du * 0.3, 0.95, dv * 0.3)
        metres.push(0, t)
        color.push(1, 1, 1)
      }
    }
    return shapeOf({ position: values(position, 3), normal: values(normal, 3), metres: values(metres, 2), color: values(color, 3) })
  }
  const greens = ['#7f9a44', '#93aa52', '#aab264', '#6d8a3c', '#b8b574']
  type Patch = readonly [u0: number, v0: number, u1: number, v1: number, many: number]
  const patches: Patch[] = [[5.4, 74.6, 31, 76, 260], [-31, 74.6, -5.4, 76, 220], [31.8, 30, 46, 75.6, 620], [-46, 30, -31.8, 75.6, 620], [5.2, 89.3, 26, 96, 700], [-26, 89.3, -5.2, 96, 500]]
  const tufts = patches.flatMap(([u0, v0, u1, v1, many]) => Array.from({ length: Math.round(many * (whole ? 1 : detail.shadows ? 0.3 : 0.18)) }, () => [u0 + random() * (u1 - u0), v0 + random() * (v1 - v0)] as const))
  const size = whole ? 1 : 1.5
  to.crowd(to.shape(`grass ${whole}`, clump(whole ? 12 : 8, 0.5)), tufts.map(([u, v]) => ({ at: [u, at(u, v), v], turn: random() * 6.3, size: [size * (1 + random()), size * (0.6 + random() * 0.7), size * (1 + random())], colour: new Color(greens[Math.floor(random() * greens.length)]) })), { name: 'flowers grass', frame: 'building', finish: 'blades', receives: true, spare: 'detail' })
  // ox-eye daisies: white, with a yellow eye, a little over the grass
  if (whole) to.crowd(to.shape('daisies', daisies), tufts.filter((_, i) => i % 3 === 0).map(([u, v]) => ({ at: [u + random() * 0.4, at(u, v), v], turn: random() * 6.3, size: 0.8 + random() * 0.5 })), { name: 'flowers daisies', frame: 'building', finish: 'blades', receives: true, spare: 'detail' })
  // a low hornbeam hedge along both sides of the court
  k.group = 'own court hedges'
  for (const [u, v0, v1] of [[-31.1, 30, 74], [31.1, 47.5, 74]]) alongLine(k, 'hedge', [u, v0, u, v1], at, { high: 0.75, thick: 0.9, step: 6, colour: '#55702f' })
  // reeds in the ditch beside the avenue
  const reeds = Array.from({ length: whole ? 420 : 90 }, () => {
    const v = -70 + random() * 145
    return [avenueAt(v) + 15.5 + random() * 2.4, v] as const
  })
  to.crowd(to.shape(`reeds ${whole}`, clump(whole ? 10 : 7, 1.5)), reeds.map(([u, v]) => ({ at: [u, at(u, v) - 0.1, v], turn: random() * 6.3, size: [0.9 + random() * 0.4, 0.8 + random() * 0.5, 0.9 + random() * 0.4], colour: new Color(['#7f8a4a', '#a3975c', '#6f7d42'][Math.floor(random() * 3)]) })), { name: 'flowers reeds', frame: 'building', finish: 'blades', receives: true, spare: 'detail' })
}

/** The street and its raised crossing, in true kerbs, lamps, signs of a cycle track, and who passes there. */
function street(work: Work) {
  const { k, lamps, whole, to, detail } = work
  k.group = 'own street before it'
  const { half, to: end } = CROSSING
  const top = COURT.top
  k.quad('court', [-half, top, end], [half, top, end], [half, top, KERB_OUT], [-half, top, KERB_OUT], '#c6bba8')
  k.quad('setts', [SHARED.from, top, KERB_OUT], [SHARED.to, top, KERB_OUT], [SHARED.to, top, KERB_IN], [SHARED.from, top, KERB_IN], '#77726c')
  k.quad('court', [-half, top, KERB_IN], [half, top, KERB_IN], [half, top, COURT.to], [-half, top, COURT.to], '#c6bba8')
  for (const [end_, way] of [[SHARED.from, -1], [SHARED.to, 1]]) { // a slope at either end for the wheels
    const slope = [[end_, top, KERB_OUT], [end_ + way * 1.6, 0.02, KERB_OUT], [end_ + way * 1.6, 0.02, KERB_IN], [end_, top, KERB_IN]] as [Point, Point, Point, Point]
    k.quad('setts', ...(way > 0 ? slope : [slope[1], slope[0], slope[3], slope[2]]) as [Point, Point, Point, Point], '#8f8a82')
  }
  for (const v of [KERB_IN, KERB_OUT]) {
    const way = v === KERB_IN ? -1 : 1
    for (const [u0, u1, high] of [[avenueAt(v) + 12, SHARED.from, 0.13], [SHARED.from, SHARED.to, top + 0.01], [SHARED.to, 130, 0.13]]) {
      k.box('ashlar', [u0, -0.3, Math.min(v, v + way * 0.2)], [u1, high, Math.max(v, v + way * 0.2)], '#a8a297')
      if (high > 0.1 || way > 0) k.box('paving', [u0, -0.3, Math.min(v + way * 0.2, v + way * 2.6)], [u1, high - 0.01, Math.max(v + way * 0.2, v + way * 2.6)], '#a79f91')
    }
  }
  for (let u = SHARED.from; u <= SHARED.to; u += 2.5) for (const v of [KERB_IN - 0.5]) if (Math.abs(u) > half) k.lathe('iron', u, v, [[0.07, 0], [0.07, 0.95], [0.05, 1], [0, 1.01]], '#46494c', 8)
  k.group = 'own lamp posts'
  const post = (u: number, v: number, du: number, dv: number) => {
    const y = work.at(u, v)
    rod(k, 'iron', [u, y - 0.2, v], [u, y + 6, v], 0.06, '#54585b', 6)
    rod(k, 'iron', [u, y + 5.95, v], [u + du * 1.1, y + 6.08, v + dv * 1.1], 0.05, '#54585b', 5)
    lamps.push({ u: u + du, v: v + dv, y: y + 5.9, round: false })
  }
  for (const u of [-62, -38, -15, 24, 48, 74, 100]) post(u, KERB_IN - 2.9, 0, 1)
  for (let v = -150; v < 150; v += whole ? 30 : 50) if (Math.abs(v - STREET.v) > 10) post(avenueAt(v) + 7.6, v, -1, 0)
  // ten more bicycles, leaning on the posts
  const parked: Parked[] = [-15, 24, 48].flatMap((u, n) => Array.from({ length: n < 2 ? 4 : 2 }, (_, i): Parked => ({ at: [u + 0.3 + (i - 1.5) * 0.5, 0.12, KERB_IN - 2.6 + i % 2 * 0.3], turn: Math.PI / 2 + (i % 2 ? 0.14 : -0.1), colour: i * 3 + n * 2 })))
  const riding: Somebody[] = []
  const ride = (u: number, v: number, turn: number, i: number) => {
    const y = v > KERB_IN && v < KERB_OUT && (u < SHARED.from || u > SHARED.to) ? 0.02 : COURT.top + 0.01
    parked.push({ at: [u, y, v], turn, colour: i })
    riding.push({ u, v, y, turn, pose: 'ride', tall: 1, ...anybody(i * 3 + 2, false) })
  }
  ride(-1.6, STREET.v - 2.6, -Math.PI / 2, 3)
  ride(19, STREET.v + 2.3, Math.PI / 2, 6)
  if (whole) {
    ride(avenueAt(20) + 5, 20, -0.35, 1)
    ride(avenueAt(44) - 5, 44, Math.PI - 0.35, 4)
    ride(avenueAt(36) - 5, 36, Math.PI - 0.35, 9)
    ride(-31, STREET.v - 2, -Math.PI / 2, 7)
    for (const [u, v, turn, i] of [[-2.2, 72, Math.PI, 2], [-1.3, 71.7, Math.PI, 8], [2.4, 68, 0.1, 11], [-26, KERB_IN - 1.4, 1.5, 14], [38, KERB_IN - 1.3, -1.5, 17], [39, KERB_IN - 1.2, -1.5, 19]]) riding.push({ u, v, y: 0.1, turn, pose: 'walk', ...anybody(i) })
  }
  setPeople(work, riding, 'people outside')
  bicycles(to, parked, detail.mouldings)
}

/** One plain electric bus on the avenue, without a name or a number. */
function bus({ k, at }: Work) {
  const v = 30
  const u = avenueAt(v) + 2.9
  const y = at(u, v) + 0.02
  k.group = 'own bus'
  const way = Math.atan(-0.364)
  const [c, s] = [Math.cos(way), Math.sin(way)]
  const place = (x: number, up: number, z: number): Point => [u + x * c + z * s, y + up, v - x * s + z * c]
  const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, finish: string, colour: string) => {
    k.quad(finish, place(x0, y0, z1), place(x1, y0, z1), place(x1, y1, z1), place(x0, y1, z1), colour)
    k.quad(finish, place(x1, y0, z0), place(x0, y0, z0), place(x0, y1, z0), place(x1, y1, z0), colour)
    k.quad(finish, place(x1, y0, z1), place(x1, y0, z0), place(x1, y1, z0), place(x1, y1, z1), colour)
    k.quad(finish, place(x0, y0, z0), place(x0, y0, z1), place(x0, y1, z1), place(x0, y1, z0), colour)
    k.quad(finish, place(x0, y1, z1), place(x1, y1, z1), place(x1, y1, z0), place(x0, y1, z0), colour)
  }
  box(-1.25, 0.35, -5.8, 1.25, 1.25, 5.8, 'painted', '#d8d8d2')
  box(-1.22, 1.25, -5.75, 1.22, 2.55, 5.75, 'hall', '#d9c9a8')
  box(-1.25, 2.55, -5.8, 1.25, 3.05, 5.8, 'painted', '#dededa')
  for (let z = -5.75; z <= 5.8; z += 1.64) box(-1.26, 1.2, z - 0.06, 1.26, 2.6, z + 0.06, 'painted', '#2c3033')
  for (const z of [-3.6, 3.4]) box(-1.27, 0, z - 0.45, 1.27, 0.9, z + 0.45, 'painted', '#1c1d1f')
}

export function grounds(work: Work) {
  trees(work)
  meadow(work)
  street(work)
  bus(work)
}

const [LAWN, MEADOW, SOIL, ROAD, TRACK, PATH] = ['#5f8138', '#6f8a40', '#4a3e30', '#55565a', '#7d5148', '#b6ab98']
/** Lawns, meadow, the street, the avenue with its cycle track, and the shade at the foot of walls. */
export function paintGrounds(pen: Pen) {
  const fill = (ring: readonly Spot[], colour: string) => {
    pen.beginPath()
    ring.forEach(([u, v], i) => (i ? pen.lineTo(u, v) : pen.moveTo(u, v)))
    pen.closePath()
    pen.fillStyle = colour
    pen.fill()
  }
  const avenue = (from: number, to: number) => [[avenueAt(-260) + from, -260], [avenueAt(-260) + to, -260], [avenueAt(260) + to, 260], [avenueAt(260) + from, 260]] as Spot[]
  fill([[avenueAt(-170) + 8, -170], [170, -170], [170, KERB_IN], [avenueAt(KERB_IN) + 8, KERB_IN]], MEADOW)
  fill([[avenueAt(KERB_OUT) + 8, KERB_OUT], [170, KERB_OUT], [170, 220], [avenueAt(220) + 8, 220]], LAWN)
  const random = chance(77)
  for (let i = 0; i < 5200; i++) { // no meadow is of one green
    const [u, v, r] = [-130 + random() * 290, -165 + random() * 330, 0.3 + random() ** 2 * 3.4]
    pen.fillStyle = ['rgba(150,160,84,.13)', 'rgba(60,84,30,.13)', 'rgba(176,166,104,.1)', 'rgba(92,122,48,.14)'][i % 4]
    pen.beginPath()
    pen.ellipse(u, v, r, r * 0.7, random() * 3, 0, 7)
    pen.fill()
  }
  // paths through the meadow: from the avenue to the back door, round the crescent pool, and out to the car park
  const trace = (line: readonly Spot[], wide: number, colour: string) => {
    pen.beginPath()
    pen.moveTo(...line[0])
    for (let i = 1; i < line.length - 1; i++) pen.quadraticCurveTo(...line[i], (line[i][0] + line[i + 1][0]) / 2, (line[i][1] + line[i + 1][1]) / 2)
    pen.lineTo(...line[line.length - 1])
    pen.strokeStyle = colour
    pen.lineWidth = wide
    pen.stroke()
  }
  pen.lineCap = pen.lineJoin = 'round'
  // mown on both sides, and the meadow left long between. All of one width before the next, so that they run into each other
  for (const [wide, colour] of [[7.5, '#6c8a3c'], [2.9, '#8f8571'], [2.5, PATH]] as const) for (const path of PATHS) trace(path, wide, colour)
  // swathes of long grass and of flowers
  for (const [n, [u, v]] of scattered(9, 29, 34).entries()) {
    const [a, b] = [17 + n % 3 * 6, 12 + n % 4 * 3]
    const fade = pen.createRadialGradient(0, 0, 0.2, 0, 0, 1)
    fade.addColorStop(0, 'rgba(168,158,88,.6)')
    fade.addColorStop(0.75, 'rgba(150,150,80,.45)')
    fade.addColorStop(1, 'rgba(150,150,80,0)')
    pen.save()
    pen.translate(u, v)
    pen.scale(a, b)
    pen.fillStyle = fade
    pen.fillRect(-1, -1, 2, 2)
    pen.restore()
    for (let i = 0; i < 260; i++) {
      const [t, r] = [random() * 6.3, Math.sqrt(random()) * 0.85]
      pen.fillStyle = i % 4 ? 'rgba(240,238,222,.75)' : 'rgba(214,176,70,.7)'
      pen.fillRect(u + Math.sin(t) * r * a, v + Math.cos(t) * r * b, 0.22, 0.22)
    }
  }
  // mown lawns beside the building and before it, and round the crescent pool
  for (const [u0, v0, u1, v1] of [[-34, 74, -4.6, KERB_IN], [4.6, 74, 34, KERB_IN], [-44, -60, 46, -32], [-26, KERB_OUT + 2.6, 26, 100]] as const) {
    fill(rect(u0, v0, u1, v1), LAWN)
    for (let u = u0, i = 0; u < u1; u += 1.7, i++) fill(rect(u, v0, Math.min(u1, u + 1.7), v1), i % 2 ? 'rgba(170,192,98,.1)' : 'rgba(24,50,16,.09)')
  }
  fill(lake(6), LAWN)
  fill(lake(1.2), '#8d8a66')
  // what is paved round the neighbours, with beds along their walls
  for (const { at, wide, deep, way = 0 } of BLOCKS) {
    fill(turnedBox(at, wide + 13, deep + 13, way), '#a59c8b')
    fill(turnedBox(at, wide + 4, deep + 4, way), '#5f7638')
  }
  // the ditch
  fill(avenue(14.6, 18.8), '#5d6a34')
  fill(avenue(15.8, 17.6), '#3a3b2c')
  // the avenue: pavement, a red cycle track on either side, and the road
  fill(avenue(-12, 12), '#8a9a52')
  fill(avenue(-11.6, -8.4), PATH)
  fill(avenue(8.4, 11.6), PATH)
  fill(avenue(-8.2, 8.2), '#a39c8e')
  fill(avenue(-8, 8), ROAD)
  fill(avenue(-7.8, -5.4), TRACK)
  fill(avenue(5.4, 7.8), TRACK)
  fill(avenue(-5.3, -5.05), '#cfcabd')
  fill(avenue(5.05, 5.3), '#cfcabd')
  for (let v = -250; v < 250; v += 7) fill([[avenueAt(v) - 0.07, v], [avenueAt(v) + 0.07, v], [avenueAt(v + 3) + 0.07, v + 3], [avenueAt(v + 3) - 0.07, v + 3]], 'rgba(226,222,208,.8)')
  // the street
  fill(rect(avenueAt(STREET.v) + 5, KERB_IN, 220, KERB_OUT), ROAD)
  for (let i = 0; i < 260; i++) {
    const [u, r] = [-120 + random() * 290, 0.4 + random() * 1.6]
    pen.fillStyle = i % 2 ? 'rgba(30,30,34,.1)' : 'rgba(150,148,146,.08)'
    pen.fillRect(u, KERB_IN + random() * 8, r * 2, r * 0.5)
  }
  for (let u = -100; u < 170; u += 6) if (Math.abs(u + 1.5) > 8) fill(rect(u, STREET.v - 0.06, u + 3, STREET.v + 0.06), 'rgba(226,222,208,.75)')
  for (const v of [KERB_IN + 0.35, KERB_OUT - 0.5]) fill(rect(-100, v, 170, v + 0.1), 'rgba(196,164,70,.75)')
  // soil under the trees beside the court, and a trodden edge along it
  for (const side of [-1, 1]) fill(rect(Math.min(side * 30.2, side * 31), 30, Math.max(side * 30.2, side * 31), 75), '#7d7350')
  fill(oval(GARDEN, 7.4, 7.4), SOIL)
  for (let v = -LONG - 3; v <= LONG; v += 4) for (const side of [-1, 1]) shade(pen, side * (innerAt(Math.max(-LONG, v)) + DEEP + 4), v, 7, 0.25)
}
