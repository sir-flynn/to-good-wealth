import { Color } from 'three'
import type { Point, Spot } from '../../kit/building/Faces'
import { offset } from '../../kit/building/Kit'
import { wall } from '../../kit/building/Walls'
import type { Pen } from '../../kit/land/plan'
import { smooth } from '../../kit/noise'
import type { Stand } from '../../kit/parts'
import { chance } from '../../kit/random'
import { shapeOf, values } from '../../kit/shape'
import type { Work } from '../kind'
import { oval } from '../curves'
import { Mason, pointed, square, tone, walls } from './mason'
import { turret } from './temple'
import { C, HALF_U, MOUND, POND, PORCH, ROAD, SMALL_POND, WALL_HIGH, WALL_U, WALL_V } from './measures'

/** How far outside the wall a spot lies. */
export const outside = (u: number, v: number) => Math.hypot(Math.max(0, Math.abs(u) - WALL_U), Math.max(0, Math.abs(v) - WALL_V))
/** Our own fields reach this far, and give way to the land of the map from here on. */
export const REACH = [430, 560] as const

type Was = (u: number, v: number) => number
const levels = new WeakMap<Was, number>()
/** A survey from the air takes temples and trees for hills. Round this one the land lies as the plain does on the whole. */
export function plain(u: number, v: number, y: number, was: Was) {
  const far = Math.hypot(u, v)
  if (far > REACH[1]) return y
  const round = (a: number, b: number, r: number, n: number) => oval([a, b], r, r, 0, 360, n).slice(1).reduce((sum, [p, q]) => sum + was(p, q), 0) / n
  let level = levels.get(was)
  if (level === undefined) levels.set(was, level = round(0, 0, 150, 16))
  const soft = (round(u, v, 50, 6) + round(u, v, 95, 8)) / 2
  let land = level + (soft - level) * smooth(4, 130, outside(u, v))
  for (const { middle: [a, b], wide } of [POND, SMALL_POND]) {
    const near = Math.hypot(u - a, v - b)
    if (near < wide + 40) land = level + (round(a, b, 95, 8) - level) * smooth(4, 130, outside(a, b)) + (land - level - (round(a, b, 95, 8) - level) * smooth(4, 130, outside(a, b))) * smooth(wide + 8, wide + 40, near)
  }
  return land + (y - land) * smooth(REACH[0], REACH[1], far)
}

/** The fields, as one sheet laid over the land outside the wall. */
function fields({ at, to, detail, whole }: Work) {
  const [rows, columns] = whole ? [26, 96] : detail.shadows ? [18, 64] : [12, 44]
  const m = new Mason()
  m.group = 'plain of fields'
  m.net('fields', rows, columns, (i, j) => {
    const a = -j / columns * Math.PI * 2 // so that it faces up
    const [s, c] = [Math.sin(a), Math.cos(a)]
    const near = Math.min(WALL_U / Math.max(1e-6, Math.abs(s)), WALL_V / Math.max(1e-6, Math.abs(c)))
    const r = near + (REACH[1] - near) * (i / (rows - 1)) ** 1.4
    return [s * r, at(s * r, c * r) + 0.1, c * r]
  }, '#ffffff', { loop: true, metres: (i, j) => {
    const a = j / columns * Math.PI * 2
    const near = Math.min(WALL_U / Math.max(1e-6, Math.abs(Math.sin(a))), WALL_V / Math.max(1e-6, Math.abs(Math.cos(a))))
    return [smooth(REACH[1], REACH[0], near + (REACH[1] - near) * (i / (rows - 1)) ** 1.4), 0]
  } })
  m.setDown(to, { casts: false })
}

/** A track, a road or a path that follows the land. */
export function ribbon(m: Mason, { at, whole }: Work, line: readonly Spot[], wide: number, colour: string, { lift = 0.16, step = whole ? 5 : 11, finish = 'ribbon' } = {}) {
  const spots: Spot[] = [line[0]]
  for (let i = 1; i < line.length; i++) {
    const [[a, b], [c, d]] = [line[i - 1], line[i]]
    const n = Math.max(1, Math.round(Math.hypot(c - a, d - b) / step))
    for (let k = 1; k <= n; k++) spots.push([a + (c - a) * k / n, b + (d - b) * k / n])
  }
  const sides = [offset(spots, wide / 2, false), offset(spots, -wide / 2, false)]
  m.net(finish, 2, spots.length, (i, j) => {
    const [u, v] = sides[1 - i][j]
    return [u, at(u, v) + lift, v]
  }, colour, { metres: (i, j) => [i * 2 - 1, j * step] })
}
/** A line that wanders a little on its way through a few spots. */
export function wander(spots: readonly Spot[], sway: number, seed: number): Spot[] {
  const random = chance(seed)
  const line: Spot[] = []
  spots.forEach((b, i) => {
    if (!i) return void line.push(b)
    const a = spots[i - 1]
    const n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 22))
    for (let k = 1; k <= n; k++) line.push([a[0] + (b[0] - a[0]) * k / n + (k < n ? (random() - 0.5) * sway : 0), a[1] + (b[1] - a[1]) * k / n + (k < n ? (random() - 0.5) * sway : 0)])
  })
  return line
}
/** The sandy tracks of the plain. The cart goes along the first. */
export const TRACKS: readonly (readonly Spot[])[] = [
  wander([[ROAD, 104], [-40, 99], [30, 97], [88, 103], [170, 140], [300, 196], [470, 230]], 5, 1),
  wander([[-12, 98], [-14, 180], [-24, 250], [-50, 284], [-90, 292]], 4, 2),
  wander([[104, 108], [110, 20], [106, -60], [84, -104], [-20, -108], [ROAD, -112]], 6, 3),
  wander([[-20, -108], [10, -190], [-24, -300], [-10, -460]], 12, 4), wander([[ROAD, -40], [-210, -80], [-330, -60], [-470, -120]], 12, 5),
  wander([[108, 0], [210, -30], [330, -96], [480, -110]], 12, 6),
]

function tracks(work: Work) {
  const m = new Mason()
  m.group = 'plain tracks'
  for (const line of TRACKS) ribbon(m, work, line, 4.4, '#c09a6c')
  ribbon(m, work, [[ROAD, -540], [ROAD - 1, -300], [ROAD, -90], [ROAD, 100], [ROAD - 4, 300], [ROAD - 20, 540]], 11, '#b08e66', { lift: 0.14 })
  ribbon(m, work, [[ROAD, -540], [ROAD - 1, -300], [ROAD, -90], [ROAD, 100], [ROAD - 4, 300], [ROAD - 20, 540]], 7.4, '#77706a', { lift: 0.19 })
  // from the west gate a path of cement to the porch, with pale tiles down its middle
  const [a, b] = [-WALL_U - 8, -HALF_U - PORCH.out - 5.6]
  ribbon(m, work, [[a, 0], [b, 0]], 5.2, '#a59a8a', { lift: 0.06 })
  m.setDown(work.to, { casts: false })
  const tiles = new Mason()
  tiles.group = 'own path'
  const n = Math.round((b - a) / 4)
  tiles.net('paving', 2, n + 1, (i, j) => [a + 4 + (b - a - 4) * j / n, work.at(a + 4 + (b - a - 4) * j / n, 0) + 0.2, i ? -0.62 : 0.62], '#b5aa98', { metres: (i, j) => [j * 4, i * 1.2] })
  tiles.setDown(work.to, { casts: false })
}

/** A gatehouse: open through the middle both ways, under two steps of roof and a small spire. */
function gatehouse(m: Mason, fine: boolean) {
  const [half, top] = [5, 7.6]
  const arch = pointed(half, 1.9, 0, 5.6, fine ? 6 : 4)
  const line: Spot[] = [[0, 0], [half * 2, 0], [half * 2, top], [0, top]]
  walls(half).forEach((W, i) => {
    m.plate('torn', W, line, -1.5, 0, C.brick, { hole: arch, inside: '#6d4938', open: true })
    m.plate('stuccoed', W, pointed(half, 2.9, 0, 6.9, 6), 0, 0.3, C.stucco, { hole: arch, inside: '#8b705b', open: true })
    for (const s of [0, half * 2 - 1.1]) m.block('torn', W, s, s + 1.1, 0, top, 0, 0.2, C.brick)
    const inner = walls(half - 1.5)[i]
    const back = wall(inner.spot(inner.length), inner.spot(0)) // and its back, seen through the arch on the other side
    m.plate('plain', back, [[0, 0], [back.length, 0], [back.length, 6], [0, 6]], 0, 0.01, '#5e4031', { hole: pointed(back.length / 2, 1.9, 0, 5.6, fine ? 6 : 4), open: true })
  })
  m.cap('plain', square(half - 1.5), 6, '#3a271e', true)
  m.sweep('brickwork', square(half), [[0.4, 0], [0.4, 0.5], [0.2, 0.7]], C.brick, { gaps: new Map([0, 1, 2, 3].map((i) => [i, { from: half - 2.6, to: half + 2.6, top: 2 }])) })
  m.sweep('brickwork', square(half), [[0, top - 0.9], [0.3, top - 0.6], [0.3, top - 0.3], [0.5, top - 0.2], [0.5, top], [-1.1, top]], C.fresh)
  for (const [r, y0, y1] of [[3.9, top, 8.9], [2.9, 8.9, 10.1]]) m.sweep('brickwork', square(r), [[0, y0], [0, y1 - 0.35], [0.22, y1 - 0.2], [0.22, y1], [-1.2, y1]], C.brick)
  m.cap('brickwork', square(2), 10.1, C.brick)
}
export const GATES: readonly { at: Spot; turn: number }[] = [{ at: [-WALL_U, 0], turn: 0 }, { at: [WALL_U, 0], turn: 0 }, { at: [0, -WALL_V], turn: 0 }, { at: [0, WALL_V], turn: 0 }]

/** The wall of brick round it all, with a coping, low here and there where it has come down. */
function enclosure({ to, at, detail }: Work) {
  const fine = detail.mouldings
  const m = new Mason()
  m.group = 'own wall'
  const random = chance(77)
  const ring = square(WALL_U, WALL_V)
  ring.forEach((a, side) => {
    const W = wall(a, ring[(side + 1) % 4])
    const n = Math.round(W.length / (fine ? 4.2 : 9))
    let fallen = 0
    const tops = Array.from({ length: n + 1 }, () => {
      if (fallen-- <= 0 && random() < (fine ? 0.05 : 0.03)) fallen = 2
      return WALL_HIGH - 0.1 + random() * 0.2 - (fallen > 0 ? 0.9 + random() * 0.7 : 0)
    })
    for (let i = 0; i < n; i++) {
      const [s0, s1] = [W.length * i / n, W.length * (i + 1) / n]
      const middle = (s0 + s1) / 2
      if (Math.abs(middle - W.length / 2) < 4.6) continue
      const point = (s: number, out: number, up: number): Point => {
        const [u, v] = W.spot(s, out)
        return [u, at(u, v) + up, v]
      }
      const whole = tops[i] > 2.3 && tops[i + 1] > 2.3
      const lines: [number, number, number][] = whole
        ? [[0.62, -0.6, -0.6], [0.62, 0.45, 0.45], [0.5, 0.55, 0.55], [0.5, tops[i] - 0.35, tops[i + 1] - 0.35], [0.66, tops[i] - 0.28, tops[i + 1] - 0.28], [0.66, tops[i] - 0.08, tops[i + 1] - 0.08], [0, tops[i] + 0.22, tops[i + 1] + 0.22]]
        : [[0.62, -0.6, -0.6], [0.55, tops[i] - 0.15, tops[i + 1] - 0.15], [0, tops[i], tops[i + 1]]]
      for (const way of [1, -1]) for (let k = 1; k < lines.length; k++) {
        const [[o0, a0, b0], [o1, a1, b1]] = [lines[k - 1], lines[k]]
        const corners: Point[] = [point(s1, o0 * way, b0), point(s0, o0 * way, a0), point(s0, o1 * way, a1), point(s1, o1 * way, b1)]
        const metres: Spot[] = [[-s1, b0], [-s0, a0], [-s0, a1 + o0 - o1], [-s1, b1 + o0 - o1]]
        if (way > 0) m.quad('torn', corners[0], corners[1], corners[2], corners[3], C.brick, metres)
        else m.quad('torn', corners[1], corners[0], corners[3], corners[2], C.brick, [metres[1], metres[0], metres[3], metres[2]])
      }
    }
  })
  m.group = 'own gatehouses'
  for (const { at: [u, v] } of GATES) m.put([u, at(u, v), v], 0, 1, () => gatehouse(m, fine))
  m.setDown(to)
  const about = { name: 'own gate turrets', frame: 'building', finish: 'torn', casts: true, receives: true } as const
  to.crowd(to.shape(`turret ${fine}`, () => turret(fine)), GATES.map(({ at: [u, v] }) => ({ at: [u, at(u, v) + 10, v] as const, size: 5.4 })), about)
  if (detail.shadows) to.crowd(to.shape('turret false', () => turret(false)), GATES.flatMap(({ at: [u, v] }) => square(4.1).map(([a, b]) => ({ at: [u + a, at(u, v) + 7.6, v + b] as const, size: 2.3 }))), about)
}

/** A pond in a low bank of trodden earth, brown and still. */
function ponds({ to, at, whole, detail }: Work) {
  for (const { middle, wide, deep } of [POND, SMALL_POND]) {
    const n = whole ? 72 : 36
    const y = at(...middle)
    const reach = (j: number) => 1 + 0.07 * Math.sin(j / n * 6.283 * 3 + wide) + 0.04 * Math.sin(j / n * 6.283 * 7)
    const rim = (j: number, out: number): Spot => {
      const a = j / n * Math.PI * 2
      return [middle[0] + Math.sin(a) * (wide * reach(j) + out), middle[1] + Math.cos(a) * (deep * reach(j) + out)]
    }
    const m = new Mason()
    m.group = 'pond banks'
    const line = [[0.3, 7], [0.75, 4], [0.95, 2], [0.5, 0.4], [-0.3, -1.4]] as const
    const tones = [tone('#a58a58'), tone('#98884e'), tone('#8a7a4a'), tone('#7a6244'), tone('#5d4b36')]
    m.net('soil', line.length, n, (i, j) => {
      const [u, v] = rim(j, line[i][1] + (i < 3 ? Math.sin(j * 2.3) * 0.5 : 0))
      return [u, (i ? y : Math.min(y, at(u, v))) + line[i][0] - (i ? 0 : 0.3), v]
    }, (i, j) => tone('#ffffff').map((_, k) => tones[i][k] * (0.85 + 0.3 * Math.abs(Math.sin(j * 1.7 + i)))) as unknown as readonly [number, number, number], { loop: true })
    m.setDown(to, { casts: false })
    const position = [middle[0], y + 0.24, middle[1]]
    const index: number[] = []
    for (let j = 0; j < n; j++) {
      const [u, v] = rim(j, 0.2)
      position.push(u, y + 0.24, v)
      index.push(0, 1 + j, 1 + (j + 1) % n)
    }
    to.add(shapeOf({ position: values(position, 3), normal: values(position.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3) }, index), { name: 'pond water', frame: 'building', finish: detail.mirror ? 'pond' : 'calm', receives: true })
  }
}

/** The height of the mound over the plain, from so many metres from its middle. */
const rise = (r: number) => MOUND.high * smooth(25, MOUND.top - 0.5, r)
export const onMound = ({ at }: Pick<Work, 'at'>, u: number, v: number) => at(...MOUND.middle) + rise(Math.hypot(u - MOUND.middle[0], v - MOUND.middle[1]))
/** The mound of earth that was thrown up for watching the sun rise, since nobody may climb the temples, and the steps up its back. */
function mound(work: Work) {
  const { to, whole } = work
  const [mu, mv] = MOUND.middle
  const m = new Mason()
  m.group = 'watching mound'
  const [rows, n] = whole ? [16, 48] : [9, 24]
  const random = chance(6)
  const bumps = Array.from({ length: rows * n }, () => random() - 0.5)
  const radius = (i: number) => 26 * (1 - i / (rows - 1))
  m.net('soil', rows, n, (i, j) => {
    const [a, r] = [j / n * Math.PI * 2, radius(i)]
    const [u, v] = [mu + Math.sin(a) * r, mv + Math.cos(a) * r]
    return [u, onMound(work, u, v) + (r > 9 && r < 24 ? bumps[i * n + j] * 0.5 : 0) - (i ? 0 : 0.5), v]
  }, (i, j) => {
    const bare = radius(i) < 8 ? 1 : 0.35 + bumps[i * n + j] * 0.9
    return [0, 1, 2].map((k) => tone('#8d8248')[k] * (1 - bare) + tone('#b08a62')[k] * bare) as unknown as readonly [number, number, number]
  }, { loop: true })
  for (let i = 0; i < 21; i++) { // logs laid as steps, up its south side
    const v = mv + 24 - i * 0.72
    const y = onMound(work, mu + 3, v)
    m.limb('woven', [[mu + 1.9, y + 0.06, v], [mu + 4.1, y + 0.06, v]], [0.1], i % 3 ? '#7b6249' : '#6b543e', 5)
  }
  m.setDown(to, { casts: whole })
}

/** Small stones and broken brick, where somebody's feet are near: on the mound, before the south porch and beside the path. */
function pebbles(work: Work) {
  const { to, at, whole } = work
  if (!whole) return
  const m = new Mason()
  m.net('x', 2, 5, (i, j) => {
    const a = j / 5 * 6.283
    const r = [1, 0.3][i] * (1 + 0.25 * Math.sin(a * 2 + 1))
    return [Math.sin(a) * r, [-0.2, 0.6][i], Math.cos(a) * r]
  }, '#ffffff', { loop: true })
  m.faces('x', [0, 1, 2, 3, 4].map((j): Point => [Math.sin(j / 5 * 6.283) * 0.3, 0.6, Math.cos(j / 5 * 6.283) * 0.3]), [[0, 1, 2], [0, 2, 3], [0, 3, 4]], '#ffffff')
  const random = chance(313)
  const stones: Stand[] = []
  const lay = (u: number, v: number, y: number) => {
    const size = 0.02 + random() ** 3 * 0.07
    stones.push({ at: [u, y, v], turn: random() * 6, size: [size * (1 + random()), size * 0.8, size], colour: new Color(['#a8805f', '#8f6350', '#b99a74', '#7d6b58'][Math.floor(random() * 4)]) })
  }
  for (let i = 0; i < 300; i++) {
    const [u, v] = [MOUND.middle[0] + (random() - 0.5) * 17, MOUND.middle[1] + (random() - 0.5) * 17]
    lay(u, v, onMound(work, u, v))
  }
  for (let i = 0; i < 260; i++) {
    const [u, v] = i % 2 ? [10 + random() * 34, 38 + random() * 26] : [-62 + random() * 24, (random() - 0.5) * 22]
    lay(u, v, at(u, v))
  }
  to.crowd(to.shape('pebble', () => m.shape()), stones, { name: 'garden things pebbles', frame: 'building', finish: 'soil', receives: true, spare: 'detail' })
}

export function grounds(work: Work) {
  pebbles(work)
  fields(work)
  tracks(work)
  enclosure(work)
  ponds(work)
  mound(work)
}

/** The bare earth inside the wall, grass that has dried, and where many feet have gone. `shades` are the spots and breadths of its trees. */
export function paintGrounds(pen: Pen, shades: readonly (readonly [u: number, v: number, wide: number])[]) {
  const random = chance(1500)
  const blot = (u: number, v: number, r: number, colour: string, flat = 0.7) => {
    pen.fillStyle = colour
    pen.beginPath()
    pen.ellipse(u, v, r, r * flat, random() * 3, 0, 7)
    pen.fill()
  }
  const soft = (u: number, v: number, r: number, rgb: string, dark: number) => {
    const fade = pen.createRadialGradient(u, v, 0, u, v, r)
    fade.addColorStop(0, `rgba(${rgb},${dark})`)
    fade.addColorStop(0.55, `rgba(${rgb},${dark * 0.6})`)
    fade.addColorStop(1, `rgba(${rgb},0)`)
    pen.fillStyle = fade
    pen.fillRect(u - r, v - r, r * 2, r * 2)
  }
  pen.fillStyle = C.earth
  pen.fillRect(-WALL_U - 2, -WALL_V - 2, WALL_U * 2 + 4, WALL_V * 2 + 4)
  for (let i = 0; i < 420; i++) soft((random() - 0.5) * 190, (random() - 0.5) * 172, 5 + random() * 15, ['138,128,70', '164,142,84', '192,160,112', '128,118,62'][i % 4], 0.4 + random() * 0.35)
  for (let i = 0; i < 900; i++) soft((random() - 0.5) * 186, (random() - 0.5) * 168, 1.2 + random() ** 2 * 5, ['120,112,56', '172,146,88', '206,172,124', '104,92,54', '150,124,78'][i % 5], 0.3 + random() * 0.4)
  for (let i = 0; i < 30000; i++) blot((random() - 0.5) * 186, (random() - 0.5) * 168, 0.05 + random() ** 3 * 0.13, ['rgba(108,104,52,.5)', 'rgba(146,122,66,.5)', 'rgba(206,172,126,.4)', 'rgba(84,66,44,.36)', 'rgba(128,120,62,.5)'][i % 5])
  // trodden round the platform, and from each gate to its porch
  pen.lineJoin = 'round'
  for (const [wide, alpha] of [[16, 0.2], [11, 0.25], [6, 0.35]]) {
    pen.strokeStyle = `rgba(203,166,122,${alpha})`
    pen.lineWidth = wide
    pen.strokeRect(-37, -37, 84, 74)
    pen.beginPath()
    for (const [a, b, c, d] of [[-WALL_U, 0, -37, 0], [47, 0, WALL_U, 0], [0, -WALL_V, 0, -37], [0, 37, 0, WALL_V]]) {
      pen.moveTo(a, b)
      pen.quadraticCurveTo((a + c) / 2 + (b ? 4 : 0), (b + d) / 2 + (a ? 4 : 0), c, d)
    }
    pen.stroke()
  }
  for (const [u, v, r] of shades) soft(u, v, r * 1.3, '40,34,26', 0.42)
  // the sky does not reach into the feet of walls
  pen.strokeStyle = 'rgba(46,34,26,.13)'
  for (const wide of [5, 3.6, 2.4, 1.4]) {
    pen.lineWidth = wide
    pen.strokeRect(-WALL_U, -WALL_V, WALL_U * 2, WALL_V * 2)
    pen.strokeRect(-29.5, -30, 59, 60)
  }
}
