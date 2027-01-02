import { Color, Vector3 } from 'three'
import type { Point, Spot } from '../../kit/building/Faces'
import type { Pen } from '../../kit/land/plan'
import type { Stand } from '../../kit/parts'
import { NATURE } from '../../kit/plants/kinds'
import { chance } from '../../kit/random'
import { shapeOf, values } from '../../kit/shape'
import { shade as dark } from '../../plain/paint'
import { rect } from '../curves'
import type { Work } from '../kind'
import { fence } from './arena'
import { BEDS } from './flowers'
import { ARCH, ARENA, BACK, DEEP, DRESSED, DRIVE, FRONT, LEFT, PADDOCK, RIGHT, TOWER, WIDE } from './measures'
import { bar, pole, turned } from './shapes'
import { shade } from './tones'
import { dryWalls, gate } from './walls'

const [TIMBER, STRAW] = ['#665a4a', '#b99a55']
/** The field round the yard. Its walls are as straight as anybody lays them by eye, and stop for a gate at the back and where the drive comes in. */
const FIELD = { left: -70, right: 88, back: -62, front: 82 }
const GATES = { back: -14, front: -24.5 }
const bowed = ([u0, v0]: Spot, [u1, v1]: Spot, bow: number): Spot[] => Array.from({ length: 6 }, (_, i) => {
  const [t, out] = [i / 5, Math.sin(i / 5 * Math.PI) * bow / Math.hypot(u1 - u0, v1 - v0)]
  return [u0 + (u1 - u0) * t + (v1 - v0) * out, v0 + (v1 - v0) * t - (u1 - u0) * out]
})
const WALLS = (() => {
  const { left, right, back, front } = FIELD
  const [nw, ne, se, sw] = rect(left, back, right, front)
  return [bowed(nw, [GATES.back - 1.9, back], 2), bowed([GATES.back + 1.9, back], ne, 3), bowed(ne, se, 5), bowed(se, [GATES.front + 2.6, front], 3), bowed([GATES.front - 2.6, front], sw, 1), bowed(sw, nw, 6)]
})()

/** A clipped ball of box. */
function ball({ k, at, flowers }: Work, [u, v]: Spot, radius: number) {
  const y = at(u, v) + radius * 0.8
  const [rows, sides] = k.fine ? [9, 18] : [6, 10]
  const way = (i: number, n: number): Point => { const [a, b] = [i / rows * Math.PI, n / sides * Math.PI * 2]; return [Math.sin(a) * Math.sin(b), -Math.cos(a), Math.sin(a) * Math.cos(b)] }
  const point = ([p, q, r]: Point): Point => [u + p * radius, y + q * radius, v + r * radius]
  for (let i = 1; i < rows; i++) for (let n = 0; n < sides; n++) {
    const four = [way(i, n), way(i, n + 1), way(i + 1, n + 1), way(i + 1, n)]
    const metre = (a: number, b: number): Spot => [b / sides * 6.3 * radius + u, 0.3 + a / rows * 3.1 * radius]
    k.quad('hedge', point(four[0]), point(four[1]), point(four[2]), point(four[3]), '#3a5c2e', [metre(i, n), metre(i, n + 1), metre(i + 1, n + 1), metre(i + 1, n)], four)
  }
  const random = chance(Math.round(u * 10 + 900))
  flowers(Array.from({ length: 130 }, () => {
    const [a, b] = [Math.acos(1 - random() * 1.5), random() * 6.283]
    return { at: [u + Math.sin(a) * Math.sin(b) * radius * 0.97, v + Math.sin(a) * Math.cos(b) * radius * 0.97] as const, y: y + Math.cos(a) * radius * 0.97, size: 0.1 + random() * 0.1, colour: ['#47703a', '#3b6231', '#557d3f'][Math.floor(random() * 3)] }
  }), 'hedge')
}

/** What stands about in the yard. */
function furniture(work: Work) {
  const { k } = work
  k.group = 'own yard things'
  const base = 0.04
  // the cobbles, through the arch to the grass behind
  const floor = (u0: number, v0: number, u1: number, v1: number) => k.quad('cobbles', [u0, base, v1], [u1, base, v1], [u1, base, v0], [u0, base, v0], '#968c7b')
  floor(-WIDE, -DEEP, WIDE, FRONT - 0.5)
  floor(-ARCH.half, BACK - 0.6, ARCH.half, -DEEP)
  k.box('dressing', [-2.4, -0.3, FRONT - 0.5], [2.4, base + 0.015, FRONT], shade(DRESSED, 0.85))
  // a mounting block of three steps
  for (let i = 0; i < 3; i++) k.box('dressing', [-6.6 + i * 0.34, 0, 5.2], [-5.2, 0.24 * (i + 1), 6.1], shade(DRESSED, 0.95 - i * 0.03))
  // straw: two bales and one across them
  const bale = (u: number, y: number, v: number, turn: number) => {
    const [c, s] = [Math.cos(turn), Math.sin(turn)]
    const P = (x: number, h: number, z: number): Point => [u + x * c + z * s, y + h, v - x * s + z * c]
    const [w, h, d] = [0.5, 0.42, 0.24]
    for (const [a, b, e, f] of [[[-w, 0, d], [w, 0, d], [w, h, d], [-w, h, d]], [[w, 0, -d], [-w, 0, -d], [-w, h, -d], [w, h, -d]], [[w, 0, d], [w, 0, -d], [w, h, -d], [w, h, d]], [[-w, 0, -d], [-w, 0, d], [-w, h, d], [-w, h, -d]], [[-w, h, d], [w, h, d], [w, h, -d], [-w, h, -d]]] as Point[][]) k.quad('thatch', P(...a), P(...b), P(...e), P(...f), STRAW, [[0, 0], [0, 1], [0.45, 1], [0.45, 0]])
    for (const x of [-0.22, 0.22]) for (const z of [-d - 0.004, d + 0.004]) bar(k, 'painted', P(x, 0, z), P(x, h, z), 0.018, 0.012, '#a8552f', [1, 0, 0], false)
  }
  const pile: Spot = [-7.35, -6.3]
  bale(pile[0] - 0.02, base, pile[1], 0.04)
  bale(pile[0] + 0.1, base + 0.43, pile[1] + 0.02, -0.1)
  bale(pile[0] + 0.25, base, pile[1] + 0.62, 0.5)
  const bucket = (u: number, v: number, colour: string) => {
    k.lathe('gloss', u, v, [[0.13, base], [0.17, base + 0.3], [0.185, base + 0.3], [0.185, base + 0.33], [0.16, base + 0.33], [0.13, base + 0.06], [0, base + 0.06]], colour, 12)
  }
  for (const [u, v, colour] of [[-7.75, -1.4, '#2f558c'], [-7.7, 2.7, '#2f558c'], [6.4, -6.3, '#2f558c'], [7.75, 0.75, '#8c3a34']] as const) bucket(u, v, colour)
  // a stone trough under a tap
  const [tu, tv] = [7.45, 5.55]
  for (const [a, b, c, d] of [[-0.75, -0.35, 0.75, -0.23], [-0.75, 0.23, 0.75, 0.35], [-0.75, -0.23, -0.62, 0.23], [0.62, -0.23, 0.75, 0.23]]) k.box('dressing', [tu + a, 0, tv + b], [tu + c, 0.55, tv + d], shade(DRESSED, 0.78))
  water(work, [tu - 0.62, tv - 0.23, tu + 0.62, tv + 0.23], 0.47, 'yard trough')
  // a broom and a fork against the wall
  for (const [u, v, head] of [[-7.98, 5.1, '#8d6b3c'], [-7.98, 5.4, '#55585c']] as const) {
    pole(k, 'painted', [u + 0.42, 0.1, v], [u - 0.12, 1.5, v], 0.016, '#9a7c52', 5)
    bar(k, 'thatch', [u + 0.44, 0.08, v - 0.18], [u + 0.44, 0.08, v + 0.18], 0.07, 0.12, head)
  }
  // behind the yard: logs stacked against its wall, and the heap of straw that every yard has
  for (let row = 0; row < 5; row++) for (let i = 0; i < 15 - row; i++) {
    const [u, y, r] = [5.2 + (i + row * 0.5) * 0.25, 0.14 + row * 0.215, 0.118 + (i * 7 + row * 3) % 4 * 0.006]
    pole(k, 'boards', [u, y, BACK - 0.08], [u, y, BACK - 0.55 - (i * 5 + row) % 3 * 0.04], r, ['#7d6547', '#8f7552', '#6a543b'][(i + row * 2) % 3], k.fine ? 7 : 5)
  }
  // round bales wait at the edge of the field
  for (const [u, v, turn] of [[-39, -14, 0.3], [-41.5, -11.6, 1.2], [-37.6, -17.6, 2.2], [-43.6, -15.4, 0.8]] as const) {
    const [p, q, y] = [Math.sin(turn) * 0.6, Math.cos(turn) * 0.6, work.at(u, v) + 0.63]
    pole(k, 'thatch', [u - p, y, v - q], [u + p, y, v + q], 0.66, '#a98f52', k.fine ? 18 : 9)
  }
  // tack on its rail beside the tower: a saddle cloth, and hay nets by two doors
  for (const [u, v, p, q] of [[-7.95, 1.72, 0, 1], [3.05, -6.45, 1, 0]] as const) {
    const net = (a: number, h: number): Point => { const r = 0.27 * Math.sin(Math.PI * Math.min(1, h * 1.08) ** 0.75); return [u + Math.sin(a) * r * (p ? 1 : 0.7), 0.92 + h * 0.72, v + Math.cos(a) * r * (q ? 1 : 0.7)] }
    k.lathe('thatch', u, v, [[0, 0.93], [0.13, 0.96], [0.2, 1.06], [0.22, 1.18], [0.17, 1.36], [0.07, 1.54], [0, 1.6]], '#8a8452', 10)
    if (k.fine) for (let i = 0; i < 10; i++) for (const way of [1, -1]) for (let n = 0; n < 5; n++) pole(k, 'canvas', net((i + way * n * 0.5) / 10 * 6.283, n / 5), net((i + way * (n + 1) * 0.5) / 10 * 6.283, (n + 1) / 5), 0.008, '#33405a', 3)
    pole(k, 'canvas', [u, 1.6, v], [u - q * 0.2, 1.95, v - p * 0.2], 0.014, '#33405a', 4)
  }
}

function water({ to }: Work, [u0, v0, u1, v1]: readonly [number, number, number, number], y: number, name: string) {
  to.add(shapeOf({ position: values([u0, y, v1, u1, y, v1, u1, y, v0, u0, y, v1, u1, y, v0, u0, y, v0], 3), normal: values([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3) }), { name: `${name} water`, frame: 'building', finish: 'pond' })
}

/** The paddock with its post and rail, its trough, and the gates of the fields. */
function fields(work: Work) {
  const { k, at, whole } = work
  k.group = 'own staddle stones'
  for (const [u, v] of [[-26.9, 10.2], [-26.4, 13.6], [-24.6, 17], [-21.2, 18.9], [-17.4, 19.3], [-13.7, 19.6], [9.8, 10.6], [8.9, 13.3]] as const) { // granaries stood on these, out of the reach of rats
    const y = at(u, v)
    const [turn, n] = [(u * 7 % 10) / 40, k.fine ? 12 : 7]
    turned(k, 'dressing', u, v, [[0.19, y - 0.2], [0.17, y + 0.1], [0.12, y + 0.5]], shade(DRESSED, 0.68), n)
    turned(k, 'dressing', u, v, [[0.1, y + 0.49], [0.29, y + 0.5], [0.33 + turn * 0.1, y + 0.55], [0.31, y + 0.64], [0.21, y + 0.74], [0.09, y + 0.785], [0.01, y + 0.795]], shade(DRESSED, 0.66 + turn * 0.4), n)
  }
  k.group = 'own paddock'
  const { left, right, back, front } = PADDOCK
  const rail = { high: 1.32, rails: 3, every: whole ? 2.6 : 5.2, colour: TIMBER, finish: 'boards', post: 0.13, lowest: 0.34 }
  fence(work, [[left + 4, front], [left, front], [left, back], [right, back], [right, front], [left + 7.6, front]], rail)
  gate(work, [left + 7.6, front], [left + 4, front])
  const [u, v] = [left + 2.2, front - 9]
  const y = at(u, v)
  // a tank of zinc, with a rolled rim
  for (const [a, b, c, d] of [[-0.36, -1, 0.36, -0.96], [-0.36, 0.96, 0.36, 1], [-0.36, -0.96, -0.32, 0.96], [0.32, -0.96, 0.36, 0.96]]) {
    k.box('seamed', [u + a, y - 0.1, v + b], [u + c, y + 0.56, v + d], '#6f7679')
    k.box('steel', [u + a - 0.02, y + 0.54, v + b - 0.02], [u + c + 0.02, y + 0.58, v + d + 0.02], '#858c8f', '')
  }
  water(work, [u - 0.32, v - 0.96, u + 0.32, v + 0.96], y + 0.46, 'paddock trough')
  k.group = 'own walls'
  dryWalls(work, WALLS, whole)
  gate(work, [GATES.back - 1.8, FIELD.back], [GATES.back + 1.8, FIELD.back])
  gate(work, [GATES.front + 2.4, FIELD.front], [GATES.front + 1.2, FIELD.front + 4.4], '#d8d4c9') // open, as somebody is expected
}

const INSIDE = (u: number, v: number, u0: number, v0: number, u1: number, v1: number, more = 0) => u > u0 - more && u < u1 + more && v > v0 - more && v < v1 + more
const aside = (u: number, v: number) => Math.min(...DRIVE.slice(1).map(([bu, bv], i) => {
  const [au, av] = DRIVE[i]
  const [dx, dz] = [bu - au, bv - av]
  const t = Math.min(1, Math.max(0, ((u - au) * dx + (v - av) * dz) / (dx * dx + dz * dz)))
  return Math.hypot(u - au - dx * t, v - av - dz * t)
}))
const bare = (u: number, v: number) => INSIDE(u, v, ARENA.left, ARENA.back, ARENA.right, ARENA.front, 0.15) || INSIDE(u, v, LEFT, BACK, RIGHT, FRONT, 0.1) || aside(u, v) < 2.5 || INSIDE(u, v, -28, 4, 9, 16) || INSIDE(u, v, -24, 16, -3, 19)

/** Long grass where no mower comes: under the rails, along the walls, and in the meadow before whoever arrives. */
function grass({ to, at, whole, detail, flowers }: Work) {
  const random = chance(1809)
  const stands: Stand[] = []
  const blooms: Parameters<Work['flowers']>[0][number][] = []
  const tones = ['#7f9a4c', '#93a557', '#6d8a42', '#a3a863', '#b3ad72']
  const put = (u: number, v: number, high: number) => {
    if (bare(u, v)) return
    stands.push({ at: [u, at(u, v) - 0.02, v], turn: random() * 6.3, size: [0.3 + random() * 0.3, high * (0.7 + random() * 0.6), 0.3 + random() * 0.3], colour: new Color(tones[Math.floor(random() * tones.length)]).multiplyScalar(0.85 + random() * 0.3) })
  }
  const along = ([a, b]: readonly Spot[], every: number, high: number, off: number) => {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    for (let s = 0; s < long; s += every * (0.5 + random())) put(a[0] + (b[0] - a[0]) * s / long + (random() - 0.5) * off, a[1] + (b[1] - a[1]) * s / long + (random() - 0.5) * off, high)
  }
  const every = detail.corners ? 0.16 : whole ? 0.24 : detail.shadows ? 0.4 : 0.9
  const { left, right, back, front } = ARENA
  for (const line of [[[left, front + 0.5], [right, front + 0.5]], [[left, back - 0.5], [right, back - 0.5]], [[right + 0.5, back], [right + 0.5, front]]] as Spot[][]) along(line, every, 0.3, 0.7)
  DRIVE.slice(1, 4).forEach((b, i) => { for (const side of [-2.75, 2.75]) along([[DRIVE[i][0] + side * 1.1, DRIVE[i][1]], [b[0] + side * 1.1, b[1]]], every * 1.6, 0.2, 0.6) })
  if (whole) {
    for (const line of WALLS) line.slice(1).forEach((b, i) => along([line[i], b], 0.8, 0.45, 1.6))
    const paddock = rect(PADDOCK.left, PADDOCK.back, PADDOCK.right, PADDOCK.front)
    paddock.forEach((a, i) => along([a, paddock[(i + 1) % 4]], 0.8, 0.32, 0.5))
  }
  for (let i = 0; i < (detail.corners ? 5000 : whole ? 1900 : detail.shadows ? 1200 : 420); i++) { // the meadow
    const [u, v] = [-34 + random() * 92, 36.5 + random() ** 1.4 * 34]
    put(u, v, v < 41 ? 0.24 : 0.34)
    if (i % 2 === 0 && !bare(u, v)) blooms.push({ at: [u, v], y: at(u, v) + 0.14, size: 0.07 + random() * 0.06, colour: random() < 0.66 ? '#cfae34' : '#dcd8c8' })
  }
  to.crowd(to.shape('grass', () => {
    const position: number[] = []
    const color: number[] = []
    const draw = chance(7)
    for (let i = 0; i < 7; i++) {
      const [a, far, lean, high] = [draw() * 6.3, draw() * 0.45, 0.15 + draw() * 0.5, 0.55 + draw() * 0.45]
      const [x, z] = [Math.cos(a * 3) * far, Math.sin(a * 3) * far]
      const [p, q] = [Math.cos(a) * 0.035, Math.sin(a) * 0.035]
      const mid = new Vector3(x - q * lean * 9, high * 0.6, z + p * lean * 9)
      const tip = new Vector3(x - q * lean * 24, high, z + p * lean * 24)
      for (const [cx, cy, cz, tone] of [[x - p, 0, z - q, 0.55], [x + p, 0, z + q, 0.55], [mid.x + p * 0.7, mid.y, mid.z + q * 0.7, 0.9], [x - p, 0, z - q, 0.55], [mid.x + p * 0.7, mid.y, mid.z + q * 0.7, 0.9], [mid.x - p * 0.7, mid.y, mid.z - q * 0.7, 0.9], [mid.x - p * 0.7, mid.y, mid.z - q * 0.7, 0.9], [mid.x + p * 0.7, mid.y, mid.z + q * 0.7, 0.9], [tip.x, tip.y, tip.z, 1.15]]) {
        position.push(cx, cy, cz)
        color.push(tone, tone, tone * 0.95)
      }
    }
    return shapeOf({ position: values(position, 3), normal: values(position.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3), color: values(color, 3) })
  }), stands, { name: 'flowers of grass', frame: 'building', finish: 'blades', receives: true, spare: 'detail' })
  flowers(blooms)
}

/** The oaks and ashes that stand alone, the thorns along the walls, and the clipped balls. */
function trees(work: Work) {
  const { plant, k } = work
  k.group = 'own box balls'
  for (const spot of [[-5.2, 9.1], [5.2, 9.1], [-1.9, 37.4]] as const) ball(work, spot, 0.72)
  const wide = (high: number, more: number) => high * NATURE.broad.wide * more
  plant('broad', [{ at: [47, -25], high: 14, wide: wide(14, 1.35) }, { at: [-36, -34], high: 16.5, wide: wide(16.5, 1.15) }], 3)
  plant('broad', [[-52, -66, 18], [-61, -61, 15], [-44, -72, 19], [66, -68, 17], [76, -65, 20], [88, -52, 16], [93, 20, 13], [-70, 50, 15], [40, 92, 14]].map(([u, v, high]) => ({ at: [u, v], high })))
  const random = chance(66)
  const thorns: { at: Spot; high: number }[] = []
  for (let v = -52; v < 74; v += 2.6 + random() * 2.6) thorns.push({ at: [FIELD.right + 7.4 - Math.abs(v - 10) * 0.06 + random(), v], high: 2 + random() * 1.5 })
  for (let u = -12; u < 80; u += 9 + random() * 13) thorns.push({ at: [u, FIELD.front + 5.4 + random() * 2], high: 1.7 + random() * 1.6 })
  for (const spot of [[-15.4, -14.4], [-17, -12.4], [-15.9, -9.6], [15.4, -14.6], [14.9, -12.2], [12.6, -14.6]] as const) thorns.push({ at: spot, high: 1.6 + random() * 1.2 })
  plant('bush', thorns, 1)
}

export function grounds(work: Work) {
  furniture(work)
  fields(work)
  trees(work)
  grass(work)
}

const [TURF, MEADOW, GRAVEL] = ['#6f8742', '#87924f', '#b39c72']
/** Turf, meadow, the gravel of the drive and the dark at the feet of walls. */
export function paintGrounds(pen: Pen) {
  const random = chance(52)
  const spots = (many: number, [u0, v0, u1, v1]: readonly number[], most: number, tones: readonly string[]) => {
    for (let i = 0; i < many; i++) {
      pen.fillStyle = tones[Math.floor(random() * tones.length)]
      pen.beginPath()
      pen.ellipse(u0 + random() * (u1 - u0), v0 + random() * (v1 - v0), 0.15 + random() ** 2 * most, 0.12 + random() ** 2 * most * 0.6, random() * 3, 0, 7)
      pen.fill()
    }
  }
  pen.fillStyle = MEADOW
  pen.fillRect(-190, -190, 380, 380)
  pen.fillStyle = TURF
  pen.beginPath()
  for (const line of WALLS) for (const [u, v] of line) pen.lineTo(u, v)
  pen.fill()
  spots(1500, [-170, -170, 170, 170], 7, ['rgba(160,160,90,.06)', 'rgba(60,84,34,.08)', 'rgba(120,140,66,.07)'])
  spots(16000, [-95, -95, 100, 100], 0.55, ['rgba(168,168,92,.17)', 'rgba(66,92,34,.2)', 'rgba(126,148,64,.18)', 'rgba(190,180,116,.1)'])
  pen.fillStyle = 'rgba(128,146,74,.75)' // the paddock is bitten short
  pen.fillRect(PADDOCK.left, PADDOCK.back, PADDOCK.right - PADDOCK.left, PADDOCK.front - PADDOCK.back)
  spots(260, [PADDOCK.left, PADDOCK.back, PADDOCK.right, PADDOCK.front], 1.6, ['rgba(84,112,48,.2)', 'rgba(160,150,90,.16)'])
  spots(70, [PADDOCK.left + 2, PADDOCK.front - 5, PADDOCK.left + 10, PADDOCK.front - 0.3], 1.3, ['rgba(126,100,66,.5)']) // and trodden bare at its gate
  for (let i = 0; i < 9; i++) { // the meadow before the arena was cut in swathes
    pen.fillStyle = i % 2 ? 'rgba(170,176,98,.13)' : 'rgba(70,90,38,.12)'
    pen.fillRect(-62, 38.5 + i * 4.2, 138, 4.2)
  }
  spots(5000, [-64, 37, 86, 84], 0.45, ['rgba(176,172,96,.2)', 'rgba(70,94,34,.22)', 'rgba(190,170,70,.16)'])
  pen.lineCap = pen.lineJoin = 'round'
  const drive = (width: number, colour: string) => {
    pen.strokeStyle = colour
    pen.lineWidth = width
    pen.beginPath()
    pen.moveTo(...DRIVE[0])
    for (let i = 1; i < DRIVE.length - 1; i++) pen.quadraticCurveTo(...DRIVE[i], (DRIVE[i][0] + DRIVE[i + 1][0]) / 2, (DRIVE[i][1] + DRIVE[i + 1][1]) / 2)
    pen.lineTo(...DRIVE[DRIVE.length - 1])
    pen.stroke()
  }
  /** The gravel before the mouth of the yard, as far as where the horsebox stands. */
  const court = (more: number, colour: string) => {
    pen.fillStyle = colour
    pen.beginPath()
    pen.moveTo(-26 - more, 7 - more)
    pen.quadraticCurveTo(-20, 5 - more, LEFT, FRONT - 0.3)
    pen.lineTo(6.5 + more, FRONT - 0.3)
    pen.quadraticCurveTo(9 + more, 13 + more, 2 + more, 15.2 + more)
    pen.quadraticCurveTo(-1.6 + more, 17, -3.4 + more, 27)
    pen.lineTo(-7.4 - more, 31)
    pen.quadraticCurveTo(-7.6 - more, 18.6 + more, -17, 18.4 + more)
    pen.quadraticCurveTo(-28 - more, 18 + more, -26 - more, 7 - more)
    pen.fill()
  }
  for (const [more, colour] of [[0.8, 'rgba(126,122,70,.45)'], [0.35, 'rgba(150,132,88,.6)'], [0, GRAVEL]] as const) {
    drive(3.7 + more * 2, colour)
    court(more, colour)
  }
  for (const off of [-0.85, 0.85]) { // two ruts where wheels have gone
    pen.save()
    pen.translate(off, 0)
    drive(0.6, 'rgba(206,188,148,.5)')
    pen.restore()
  }
  // grass creeps in from both sides, and stands between the ruts
  for (let i = 0; i < 2600; i++) {
    const [u, v] = [-50 + random() * 60, 7 + random() * 92]
    const far = aside(u, v)
    if (far > 2.5 || v < 24 || (far < 1.35 && far > 0.3)) continue
    pen.fillStyle = ['rgba(104,124,58,.55)', 'rgba(132,140,76,.5)', 'rgba(150,140,86,.4)'][i % 3]
    pen.beginPath()
    pen.ellipse(u, v, 0.12 + random() * 0.4, 0.1 + random() * 0.25, random() * 3, 0, 7)
    pen.fill()
  }
  for (let i = 0; i < 9000; i++) { // and its stones are not all of one colour
    const [u, v] = [-25 + random() * 31, 7 + random() * 34]
    if (aside(u, v) > 1.9 && (v > 17 || u > 6 - (v - 7) * 0.5)) continue
    pen.fillStyle = i % 2 ? 'rgba(96,82,58,.1)' : 'rgba(222,206,170,.12)'
    pen.fillRect(u, v, 0.06 + random() * 0.14, 0.06 + random() * 0.14)
  }
  // a path worn from the arch over the grass
  for (const [width, colour] of [[2.6, 'rgba(150,134,92,.4)'], [1.3, 'rgba(160,138,98,.55)']] as const) {
    pen.strokeStyle = colour
    pen.lineWidth = width
    pen.beginPath()
    pen.moveTo(0, TOWER.v)
    pen.quadraticCurveTo(1, -34, GATES.back, FIELD.back)
    pen.stroke()
  }
  pen.fillStyle = '#5a4733'
  for (const [u0, u1] of BEDS) pen.fillRect(u0 - 0.1, FRONT, u1 - u0 + 0.2, 0.95)
  for (const [u0, v0, u1, v1] of [[LEFT, FRONT, RIGHT, FRONT], [LEFT, BACK, RIGHT, BACK], [LEFT, BACK, LEFT, FRONT], [RIGHT, BACK, RIGHT, FRONT]]) for (let i = 0; i <= 14; i++) dark(pen, u0 + (u1 - u0) * i / 14, v0 + (v1 - v0) * i / 14, 2, 0.28)
  for (const line of WALLS) line.slice(1).forEach(([bu, bv], i) => {
    const [au, av] = line[i]
    const many = Math.ceil(Math.hypot(bu - au, bv - av) / 1.6)
    for (let n = 0; n <= many; n++) dark(pen, au + (bu - au) * n / many, av + (bv - av) * n / many, 1.5, 0.3)
  })
}
