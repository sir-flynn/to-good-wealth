import { Color, CylinderGeometry, Vector3 } from 'three'
import type { Spot } from '../../kit/building/Faces'
import type { Stand } from '../../kit/parts'
import { NATURE } from '../../kit/plants/kinds'
import { chance } from '../../kit/random'
import { shapeOf, values } from '../../kit/shape'
import type { Work } from '../kind'
import { onMound, outside, TRACKS } from './grounds'
import { Mason, tone } from './mason'
import { from, MOUND, POND, ROAD, SMALL_POND, TURN, WALL_U, WALL_V } from './measures'
import { NEIGHBOURS } from './others'

interface Tree { at: Spot; high: number; wide: number; tint: Color; ring: 0 | 1 | 2 | 3; kind: 'broad' | 'olive' | 'bush' }

const segment = ([a, b]: Spot, [c, d]: Spot, u: number, v: number) => {
  const [p, q] = [c - a, d - b]
  const t = Math.min(1, Math.max(0, ((u - a) * p + (v - b) * q) / (p * p + q * q)))
  return Math.hypot(u - a - p * t, v - b - q * t)
}
const DOOR = from(146, 140)
const SUNRISE = from(290, 270)
const FAR_BACK = from(520, 140)
/** Near one of the spots from which people look. */
const closeTo = (u: number, v: number, within: number) => [DOOR, MOUND.middle, SUNRISE].some(([a, b]) => Math.hypot(u - a, v - b) < within)
/** Whether a tree of such a height may stand there: off the paths, off the water, off the other temples, and out of the way of whoever arrives. */
function free(u: number, v: number, high: number) {
  const out = outside(u, v)
  if (out > 0 && out < 3.5) return false
  if (!out && (Math.abs(Math.abs(u) - WALL_U) < 3 || Math.abs(Math.abs(v) - WALL_V) < 3)) return false
  if (Math.abs(u - 3) < 43 && Math.abs(v) < 38) return false
  if (!out && ((Math.abs(v) < 7 && Math.abs(u) > 30) || (Math.abs(u) < 6 && Math.abs(v) > 30))) return false
  if (Math.abs(u - ROAD) < 7) return false
  for (const { middle: [a, b], wide } of [POND, SMALL_POND]) if (Math.hypot(u - a, v - b) < wide + 5) return false
  if (Math.hypot(u - MOUND.middle[0], v - MOUND.middle[1]) < 24) return false
  // from the mound one looks over the pond, and from the air down to the porches
  if (high > 2.5 && segment(MOUND.middle, [0, 40], u, v) < 20 && v > 60) return false
  if (high > 3 && segment(DOOR, FAR_BACK, u, v) < 26) return false
  if (high > 5.5 && segment(DOOR, [14, 20], u, v) < 30) return false
  // towards the sun the temple and one bell stupa stand against the sky
  if (high > 1.6 && (Math.hypot(u - SUNRISE[0], v - SUNRISE[1]) < 34 || segment(SUNRISE, [-60, 0], u, v) < 20 || segment(SUNRISE, from(150, 252), u, v) < 24)) return false
  if (TRACKS.some((line) => line.some((spot, i) => i > 0 && segment(line[i - 1], spot, u, v) < 3.4))) return false
  return !NEIGHBOURS.some(({ at: [a, b], size }) => Math.hypot(a - u, b - v) < 7 * size + 2)
}

function wood({ detail }: Pick<Work, 'detail'>): Tree[] {
  const random = chance(611)
  const trees: Tree[] = []
  const dry = (light: number) => new Color(0.94 + random() * 0.26, 0.98 + random() * 0.14, 0.72 + random() * 0.24).multiplyScalar(light)
  const put = (u: number, v: number, high: number, ring: Tree['ring'], kind: Tree['kind'] = 'broad') => {
    if (!free(u, v, high)) return
    const wide = high * NATURE[kind].wide * (kind === 'broad' ? 1.18 : 1) * (0.9 + random() * 0.35)
    if (trees.some((each) => Math.hypot(each.at[0] - u, each.at[1] - v) < (each.wide + wide) * 0.8)) return
    const tint = dry(0.92 + random() * 0.3)
    trees.push({ at: [u, v], high, wide, ring, kind, tint })
    // few stand alone: one or two lower crowns lean against most of them
    for (let n = random() < 0.35 ? 0 : random() < 0.7 ? 1 : 2; n > 0 && ring; n--) {
      const [a, by] = [random() * 6.283, 0.5 + random() * 0.3]
      const spot: Spot = [u + Math.sin(a) * wide * 0.95, v + Math.cos(a) * wide * 0.95]
      if (free(...spot, high * by)) trees.push({ at: spot, high: high * by, wide: wide * (by + 0.12), ring: 1, kind: 'broad', tint: tint.clone().multiplyScalar(0.9 + random() * 0.25) })
    }
  }
  // the old ones inside the wall, neem and tamarind
  for (const [u, v, high] of [[-62, 62, 10.5], [-72, 44, 8.6], [-80, 70, 9.5], [-44, 72, 8], [66, -58, 10.6], [76, -40, 8.8], [52, -70, 9.4], [-64, -54, 11], [-78, -30, 8.4], [-50, -68, 9.2], [-74, -72, 10], [22, -72, 8.4], [-56, 20, 7], [-58, -17, 7.6], [78, 30, 5.2], [70, 66, 5], [30, 72, 5.2], [-24, 70, 6.4]]) put(u, v, high, detail.mouldings && (detail.corners || v > 15) ? 2 : 1)
  for (let i = 0; i < 900 && trees.length < (detail.corners ? 82 : detail.shadows ? 66 : 50); i++) put((random() - 0.5) * 176, (random() - 0.5) * 158, 3 + random() ** 1.6 * 7, 1, random() < 0.16 ? 'olive' : 'broad')
  // and outside, thicker, in rows along the banks of the fields
  const most = detail.corners ? 660 : detail.garden === 'whole' ? 430 : detail.shadows ? 300 : 190
  for (let i = 0; i < 12000 && trees.length < most; i++) {
    const [r, a] = [112 + random() ** 0.8 * 350, random() * 360]
    const [u, v] = from(r, a)
    if (outside(u, v) < 4) continue
    const grove = Math.sin(u * 0.021 + 1.3) * Math.cos(v * 0.026) + 0.4 * Math.sin((u - v) * 0.05)
    if (random() > 0.3 + grove * 0.9) continue
    put(u, v, 3.6 + random() ** 1.4 * 7.5, closeTo(u, v, detail.corners ? 95 : 72) && detail.mouldings ? 2 : closeTo(u, v, detail.corners ? 150 : 120) || r < (detail.corners ? 175 : 100) ? 1 : 0, r < 215 && random() < 0.14 ? 'olive' : 'broad')
  }
  return trees
}
let known: { level: string; trees: Tree[] } | null = null
const woodOf = (work: Pick<Work, 'detail'>) => (known?.level === `${work.detail.garden}${work.detail.shadows}${work.detail.mouldings}` ? known : known = { level: `${work.detail.garden}${work.detail.shadows}${work.detail.mouldings}`, trees: wood(work) }).trees
/** Where the trees inside the wall stand, for the shade that is painted under them. */
export const shades = (): [number, number, number][] => (known?.trees ?? []).filter(({ at: [u, v] }) => outside(u, v) === 0).map(({ at: [u, v], wide }) => [u, v, wide])

/** A toddy palm: a bare black stem, and a round head of stiff fans with the dead ones hanging under it. A metre high. */
function toddy(fine: boolean) {
  const [position, normal, color]: number[][] = [[], [], []]
  const random = chance(14)
  const add = (p: Vector3, n: Vector3, [r, g, b]: readonly [number, number, number], by: number) => {
    position.push(p.x, p.y, p.z)
    normal.push(n.x, n.y, n.z)
    color.push(r * by, g * by, b * by)
  }
  const head = new Vector3(0, 0.86, 0)
  const [out, side, up, tip, root] = [new Vector3(), new Vector3(), new Vector3(), new Vector3(), new Vector3()]
  const fans = fine ? 34 : 15
  for (let i = 0; i < fans; i++) {
    const h = 1 - 1.55 * (i + 0.5) / fans
    const a = i * 2.39996
    const s = Math.sqrt(1 - Math.min(1, h * h))
    out.set(Math.sin(a) * s, h * 0.9, Math.cos(a) * s).normalize()
    side.set(out.z, 0.2 - random() * 0.4, -out.x).normalize()
    up.crossVectors(out, side).normalize()
    const dead = h < -0.25
    const tint = tone(dead ? '#8a6c47' : ['#4f5f2c', '#5f7036', '#71803f'][i % 3])
    root.copy(head).addScaledVector(out, 0.045)
    const spikes = fine ? 7 : 4
    for (let k = 0; k < spikes; k++) {
      const [b0, b1] = [k, k + 1].map((each) => (each / spikes - 0.5) * 2.7)
      const long = 0.125 * (0.85 + random() * 0.3)
      add(root, out, tint, 0.55)
      for (const [b, l] of [[b0, 0.72], [(b0 + b1) / 2, 1]] as const) add(tip.copy(root).addScaledVector(out, Math.cos(b) * long * l).addScaledVector(side, Math.sin(b) * long * l), out, tint, 1)
      if (!fine) continue
      add(root, out, tint, 0.55)
      for (const [b, l] of [[(b0 + b1) / 2, 1], [b1, 0.72]] as const) add(tip.copy(root).addScaledVector(out, Math.cos(b) * long * l).addScaledVector(side, Math.sin(b) * long * l), out, tint, 1)
    }
  }
  const stem = new CylinderGeometry(0.014, 0.023, 0.84, fine ? 7 : 4, 3, true).translate(0, 0.42, 0).toNonIndexed()
  const { position: p, normal: n } = stem.attributes
  for (let i = 0; i < p.count; i++) add(tip.fromBufferAttribute(p, i), up.fromBufferAttribute(n, i), tone('#5b5148'), 0.85 + 0.3 * (Math.round(p.getY(i) * 20) % 2))
  return shapeOf({ position: values(position, 3), normal: values(normal, 3), color: values(color, 3) })
}

/** A tuft of dry grass: blades that lean out from one root. A metre high, more or less. */
function tuft(blades: number) {
  const random = chance(9)
  const [position, normal, color]: number[][] = [[], [], []]
  for (let i = 0; i < blades; i++) {
    const [a, lean, h, w] = [i / blades * 6.283 + random(), 0.2 + random() * 0.55, 0.55 + random() * 0.45, 0.035 + random() * 0.02]
    const [x, z] = [Math.sin(a), Math.cos(a)]
    const point = (t: number, s: number) => [x * (0.07 + lean * t * t) + z * s * w * (1 - t), h * t, z * (0.07 + lean * t * t) - x * s * w * (1 - t)]
    for (const [t, s] of [[0, -1], [0, 1], [0.55, 1], [0, -1], [0.55, 1], [0.55, -1], [0.55, -1], [0.55, 1], [1, 0]]) {
      position.push(...point(t, s))
      normal.push(x * 0.4, 0.9, z * 0.4)
      color.push(...tone(i % 3 ? '#ffffff' : '#d8dcae', 0.55 + 0.5 * t))
    }
  }
  return shapeOf({ position: values(position, 3), normal: values(normal, 3), color: values(color, 3) })
}

/** A wood too far off for anybody to count its trees: a low lump of leaves, a metre high and as wide each way. */
function grove() {
  const m = new Mason()
  const random = chance(77)
  const [rows, n] = [3, 8]
  const own = Array.from({ length: rows * n }, () => random())
  m.net('x', rows, n, (i, j) => {
    const [a, t] = [j / n * 6.283, i / (rows - 1)]
    const r = i === rows - 1 ? 0.12 : (1 - t ** 2 * 0.7) * (0.75 + own[i * n + j] * 0.4)
    return [Math.sin(a) * r, t ** 0.7 * (0.75 + own[i * n + (j * 4) % n] * 0.4) - 0.06, Math.cos(a) * r]
  }, (i, j) => tone('#66703f', 0.5 + i * 0.18 + own[i * n + j] * 0.25), { loop: true })
  return m.shape()
}
/** Woods and rows of trees from where ours end to the haze. */
function groves({ to, at, detail, whole, plant }: Work) {
  const random = chance(808)
  const clear = (u: number, v: number) => segment(DOOR, FAR_BACK, u, v) > 40 && Math.abs(u - ROAD) > 30
  // as far as one still sees that they are trees, a few stand for many, broad and low
  const nearer = Array.from({ length: detail.corners ? 540 : whole ? 380 : detail.shadows ? 230 : 58 }, () => {
    const at = from(440 + random() ** 1.2 * 1300, random() * 360)
    const high = 5 + random() * 6
    return { at, high, wide: high * (0.45 + random() ** 2 * 1.1), tint: new Color(0.9 + random() * 0.35, 0.95 + random() * 0.15, 0.75 + random() * 0.3), y: 0 }
  }).filter(({ at: [u, v] }) => clear(u, v))
  plant('broad', nearer.map((each) => ({ ...each, y: at(...each.at) - each.high * 0.22 })), 0)
  const stands = Array.from({ length: whole ? 420 : detail.shadows ? 230 : 58 }, () => {
    const [u, v] = from(1500 + random() ** 1.2 * 3600, random() * 360)
    const wide = 7 + random() ** 2 * 16
    return { at: [u, at(u, v) - 0.5, v] as const, turn: random() * 6.3, size: [wide, 4 + random() * 4, wide * (0.3 + random() * 0.4)] as const, colour: new Color(1 + random() * 0.5, 1 + random() * 0.25, 0.9 + random() * 0.3) }
  }).filter(({ at: [u, , v] }) => clear(u, v))
  to.crowd(to.shape('grove', grove), stands, { name: 'groves far off', frame: 'building', finish: 'soil' })
  return nearer
}

/** Long shadows for what stands beyond the true ones, and for everything on the smallest screens, which have none. */
function shadows({ to, at, detail }: Work, trees: readonly { at: Spot; high: number; wide: number }[]) {
  const m = new Mason()
  m.net('x', 2, 2, (i, j) => [1 - j * 2, 0, i], '#ffffff', { metres: (i, j) => [j * 2 - 1, i] })
  const turn = (295 - 180 + TURN) * -Math.PI / 180 // away from the sun, which stands at 115
  const all = [...trees, ...NEIGHBOURS.map(({ at: spot, size }) => ({ at: spot, high: 11 * size, wide: 4.6 * size }))]
  const reach = detail.shadows ? 138 : 0
  const stands = all.filter(({ at: [u, v] }) => Math.max(Math.abs(u), Math.abs(v)) > reach).map(({ at: [u, v], high, wide }) => {
    const long = high * 5.2
    const [p, q] = [u - Math.sin(turn) * long * 0.1, v - Math.cos(turn) * long * 0.1]
    return { at: [p, at(u, v) + 0.24, q] as const, turn, size: [wide * 1.15, 1, long] as const }
  })
  to.crowd(to.shape('long shadow', () => m.shape()), stands, { name: 'long shadows', frame: 'building', finish: 'shadow' })
}

export function growing(work: Work) {
  shadows(work, [...woodOf(work), ...groves(work)])
  const { plant, at, to, detail, whole } = work
  const groups = new Map<string, Tree[]>()
  for (const tree of woodOf(work)) groups.set(`${tree.kind} ${tree.ring}`, [...(groups.get(`${tree.kind} ${tree.ring}`) ?? []), tree])
  // they branch low, and the kit's stand on tall stems: so they are set a little into the ground
  for (const trees of groups.values()) plant(trees[0].kind, trees.map((tree) => ({ ...tree, high: tree.high * 1.22, y: at(...tree.at) - tree.high * 0.23 })), trees[0].ring)

  const random = chance(23)
  // thorn and weeds: along the foot of the wall on both sides, and by the banks
  const scrub: Parameters<Work['plant']>[1][number][] = []
  const tries = detail.corners ? 300 : whole ? 150 : detail.shadows ? 150 : 90
  for (let i = 0; i < tries; i++) {
    const near = i % 3 > 0
    const [u, v] = near
      ? (random() < 0.5 ? [(random() < 0.5 ? -1 : 1) * (WALL_U + (random() < 0.35 ? -2.4 : 2.4) + random() * 2), (random() - 0.5) * 170] : [(random() - 0.5) * 186, (random() < 0.5 ? -1 : 1) * (WALL_V + (random() < 0.35 ? -2.4 : 2.4) + random() * 2)])
      : from(112 + random() * 130, random() * 360)
    if (TRACKS.some((line) => line.some((spot, k) => k > 0 && segment(line[k - 1], spot, u, v) < 3)) || Math.abs(u - ROAD) < 5.5 || (Math.abs(u) < 7 && Math.abs(v) < 100) || Math.abs(v) < 7 || (!near && !free(u, v, 1))) continue
    const high = 0.7 + random() ** 2 * 1.7
    scrub.push({ at: [u, v], high, wide: high * (0.7 + random() * 0.5), tint: new Color(1.35 + random() * 0.5, 1.2 + random() * 0.25, 0.75 + random() * 0.3) })
  }
  for (let i = 0; i < (detail.corners ? 130 : whole ? 110 : 40); i++) { // low weeds inside the wall
    const [u, v] = [(random() - 0.5) * 172, (random() - 0.5) * 154]
    if (free(u, v, 1)) scrub.push({ at: [u, v], high: 0.5 + random() * 0.8, wide: 0.5 + random() * 0.9, tint: new Color(1.2 + random() * 0.6, 1.15 + random() * 0.3, 0.8 + random() * 0.3) })
  }
  plant('bush', scrub, 0)

  // in twos and threes, the first of them on the right of those who watch the sun come up
  const fronds: Stand[] = []
  const pick = chance(1044)
  for (let clump = 0; clump < (whole ? 12 : detail.shadows ? 8 : 5); clump++) {
    const [r, a] = clump ? [150 + pick() * 280, 262 + clump * 31 + pick() * 20] : [205, 250]
    for (let i = 0; i < 2 + (clump % 2 ? 0 : 1); i++) {
      const [u, v] = from(r + i * 5.5 + pick() * 3, a + i * 2.2 - pick())
      const high = 15.5 - i * 1.6 + pick() * 1.4
      if (clump && !free(u, v, high)) continue
      fronds.push({ at: [u, at(u, v) - 0.1, v], turn: pick() * 6, size: high, colour: new Color().setScalar(0.9 + pick() * 0.25) })
    }
  }
  to.crowd(to.shape(`toddy ${whole}`, () => toddy(whole)), fronds, { name: 'toddy palms', frame: 'building', finish: 'frond', casts: true, receives: true })

  // dry grass where somebody stands near it: round the mound, by the arrival, along the path and the foot of the temple
  const blades: { at: [number, number, number]; turn: number; size: [number, number, number]; colour: Color }[] = []
  const grow = (u: number, v: number, size: number, y = at(u, v)) => blades.push({ at: [u, y, v], turn: random() * 6.3, size: [size * 1.1, size, size * 1.1], colour: new Color(['#b59a5e', '#a8955a', '#948c4c', '#c4a870', '#7f8344'][Math.floor(random() * 5)]).multiplyScalar(0.9 + random() * 0.3) })
  const share = detail.corners ? 1.1 : whole ? 0.42 : detail.shadows ? 0.36 : 0.08
  for (let i = 0; i < 1150 * share; i++) { // inside the wall, in drifts
    const [u, v] = [(random() - 0.5) * 180, (random() - 0.5) * 162]
    if ((Math.abs(u - 4) < 41 && Math.abs(v) < 36) || (Math.abs(v) < 3.4 && u < 0) || (Math.sin(u * 0.13) + Math.sin(v * 0.11 + u * 0.05) + random() < 0.6)) continue
    grow(u, v, 0.45 + random() * 0.55)
  }
  for (let i = 0; i < 260 * share; i++) { // beside the path
    const u = -84 + random() * 48
    grow(u, (random() < 0.5 ? -1 : 1) * (3.1 + random() ** 2 * 7), 0.25 + random() * 0.4)
  }
  for (let i = 0; i < 620 * share; i++) { // on the mound
    const [a, r] = [random() * 6.283, 5.6 + random() * 17]
    const [u, v] = [MOUND.middle[0] + Math.sin(a) * r, MOUND.middle[1] + Math.cos(a) * r]
    if (v > MOUND.middle[1] && Math.abs(u - MOUND.middle[0] - 3) < 1.7) continue
    grow(u, v, 0.3 + random() * 0.5, onMound(work, u, v) - 0.05)
  }
  for (const { middle: [a, b], wide, deep } of [POND, SMALL_POND]) for (let i = 0; i < wide * 8 * share; i++) { // reeds round the water
    const t = random() * 6.283
    if (Math.sin(t * 5) + random() < 0.1) continue
    const out = 1.5 + random() * 4
    const [u, v] = [a + Math.sin(t) * (wide * 1.03 + out), b + Math.cos(t) * (deep * 1.03 + out)]
    grow(u, v, 0.6 + random() * 0.8, at(a, b) + 0.5)
  }
  for (let i = 0; i < 620 * share; i++) { // and where one stands to see the sun behind it all
    const [a, b] = [(0.2 + random() * 0.8) * 2.2 + TURN * Math.PI / 180, 9 + random() * 60] // before them, as they look to the east
    const [u, v] = [SUNRISE[0] + Math.sin(a) * b, SUNRISE[1] - Math.cos(a) * b]
    if (outside(u, v) > 3 && Math.sin(u * 0.19 + v * 0.07) + Math.sin(v * 0.23) + random() * 1.4 > 0.4 && Math.abs(u - ROAD) > 7) grow(u, v, 0.5 + random() * 0.8)
  }
  for (let i = 0; i < 420 * share; i++) { // outside, between the wall and whoever arrives
    const [u, v] = [20 + random() * 110, WALL_V + 4 + random() * 50]
    if (TRACKS[0].some((spot, k) => k > 0 && segment(TRACKS[0][k - 1], spot, u, v) < 2.6) || Math.sin(u * 0.17 + v * 0.09) + random() < 0.4) continue
    grow(u, v, 0.35 + random() * 0.5)
  }
  to.crowd(to.shape(`tuft of straw ${whole}`, () => tuft(whole ? 8 : 6)), blades, { name: 'dry grass', frame: 'building', finish: 'blades', receives: true, spare: 'detail' })
}
