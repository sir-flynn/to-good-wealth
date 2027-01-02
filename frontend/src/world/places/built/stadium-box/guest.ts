import type { Point } from '../../kit/building/Faces'
import { clamp, smooth } from '../../kit/noise'
import { add, type Clay, cross, dot, egg, type Field, join, KIND, less, mix, rod, rough, unit, without } from './clay'

// People to stand beside: cloth that folds where it is bent, collars and cuffs, hands with fingers, and hair in a cut that has a name.
// Nobody in particular. Metres, 1.76 m tall, facing the south.

export type Cut = 'short' | 'curls' | 'bob' | 'long' | 'tail' | 'bun' | 'bald'
export type Cloth = 'coat' | 'jumper' | 'hoodie' | 'puffer' | 'denim' | 'shirt'
/** How a hand is held: how far its fingers are bent, 0 to 1, which way they point, and what its palm looks at. */
export interface Grip { curl: number; way?: Point; palm?: Point }

export interface Guest {
  top: Cloth; colour: string
  legs: string; denim?: boolean; shoes?: string; skin: string
  hair: string; cut: Cut; hat?: 'cap' | 'bobble'; hatColour?: string
  scarf?: 'front' | 'back' | 'both'; shout?: boolean
  /** How broad the shoulders, the waist and the hips are, against the usual. */
  build?: Point
  hips?: Point; lean?: number; aside?: number
  hands: readonly [Point, Point]; grips?: readonly [Grip, Grip]; elbows?: readonly [Point, Point]; feet?: readonly [Point, Point]
  /** Degrees the head is turned aside and tipped back. */
  look?: readonly [number, number]
  seed?: number
}
/** How fine the skins are, 1 at the best, and what may be left rough since nobody sees it. */
export interface Fineness { by: number; face?: number; legs?: number; /** No mesh of the coat is wider than this, in metres. */ most?: number }

/** Between two ends, with each half so long, towards a hint. */
function bend(from: Point, to: Point, half: number, hint: Point): Point {
  const line = less(to, from)
  const long = Math.min(Math.hypot(...line), half * 1.99)
  const way = unit(line)
  const aside = unit(add(hint, way, -dot(hint, way)))
  return add(add(from, way, long / 2), aside, Math.sqrt(Math.max(0, half * half - long * long / 4)))
}

/** From the hem to the neck: how high, half as wide, half as deep, and how far forward its middle is. */
const TRUNK = [[-0.45, 0.215, 0.15, 0], [-0.2, 0.2, 0.142, -0.005], [-0.04, 0.18, 0.135, -0.008], [0.12, 0.158, 0.112, 0.004], [0.28, 0.178, 0.122, 0.008], [0.38, 0.176, 0.116, -0.004], [0.455, 0.125, 0.088, -0.016], [0.52, 0.066, 0.066, -0.012], [0.6, 0.06, 0.06, -0.004]] as const
const HEMS: Record<Cloth, number> = { coat: -0.3, jumper: -0.07, hoodie: -0.08, puffer: -0.06, denim: -0.04, shirt: -0.1 }
const EXTRA: Record<Cloth, number> = { coat: 0.02, jumper: 0.01, hoodie: 0.016, puffer: 0.034, denim: 0.012, shirt: 0.004 }

/** A limb of two rods, with creases on the inside of its bend and slacker folds all along. */
function limb([a, b, c]: readonly [Point, Point, Point], [r0, r1, r2]: Point, { slack, seed, quilt = 0, end = 0 }: { slack: number; seed: number; quilt?: number; /** Cut off so far before its end. */ end?: number }) {
  const [u, w] = [less(b, a), less(c, b)]
  const [lu, lw] = [Math.hypot(...u), Math.hypot(...w)]
  const [pu, pw] = [unit(u), unit(w)]
  const bent = Math.acos(clamp(dot(pu, pw), -1, 1))
  const inner = bent > 0.05 ? unit(less(mix(a, c, 0.5), b)) : unit(cross(pu, [0.3, 0.2, 1]))
  const aside = unit(cross(pu, inner))
  /** Where a spot is on it: how far beyond the elbow, how far from its bone, and its two sides. */
  const where = (x: number, y: number, z: number) => {
    const [p0, p1, p2] = [x - b[0], y - b[1], z - b[2]]
    const s = clamp(-(p0 * pu[0] + p1 * pu[1] + p2 * pu[2]), 0, lu)
    const t = clamp(p0 * pw[0] + p1 * pw[1] + p2 * pw[2], 0, lw)
    const near = (way: Point, by: number): Point => [p0 - way[0] * by, p1 - way[1] * by, p2 - way[2] * by]
    const [m, n] = [near(pu, -s), near(pw, t)]
    const [dm, dn] = [Math.hypot(...m), Math.hypot(...n)]
    const upper = dm - (r1 + (r0 - r1) * s / lu)
    const fore = dn - (r1 + (r2 - r1) * t / lw)
    const first = upper < fore
    const off = first ? m : n
    return { upper, fore, along: first ? -s : t, in: dot(off, inner), to: dot(off, aside), out: (first ? dm : dn) || 1e-9 }
  }
  const field: Field = (x, y, z) => {
    const { upper, fore, along, in: i, to, out } = where(x, y, z)
    let d = join(upper, fore, 0.03)
    if (d > 0.08 || d < -0.05) return d
    const turned = i / out
    const crease = Math.min(1, bent / 1.5) * Math.exp(-((along / 0.075) ** 2)) * (0.35 + 0.65 * smooth(-0.4, 0.8, turned))
    d += 0.009 * crease * Math.cos(along * 2 * Math.PI / 0.042 + to * 20)
    d += slack * (rough(along * 15 + to * 14 + seed, turned * 1.7 + along * 6, seed * 1.7) - 0.5) * (1 - smooth(0.9, 1, along / lw))
    if (quilt) d -= quilt * Math.sqrt(Math.abs(Math.cos(along * Math.PI / 0.085)))
    if (end || slack) { const cut = (x - c[0]) * pw[0] + (y - c[1]) * pw[1] + (z - c[2]) * pw[2] + end; d = Math.max(d, cut) }
    return d
  }
  return { field, where, bent, long: lw, wrist: pw }
}

/** Ears, nose, brow and chin in one, about the middle of the head: y up and z to the front. */
function faceOf(wide: number, cell: number): Field {
  const plump = Math.max(0, cell - 0.012) * 0.45 // a skin with wide meshes would pinch a fine nose
  const skull = egg([0, 0.034, -0.012], [0.073 * wide, 0.083, 0.092])
  const mask = egg([0, -0.032, 0.02], [0.0585 * wide, 0.077, 0.0675])
  const flesh = egg([0.034 * wide, -0.052, 0.036], [0.027, 0.03, 0.03])
  const chin = egg([0, -0.096, 0.058], [0.022, 0.016, 0.018])
  const jaw = rod([0.046 * wide, -0.056, 0.004], [0.014, -0.092, 0.05], 0.019, 0.015)
  const brow = rod([0.012, 0.03, 0.079], [0.042, 0.03, 0.064], 0.0105, 0.009)
  const nose = rod([0, 0.021, 0.084], [0, -0.022, 0.103 - plump], 0.0062 + plump, 0.0112 + plump)
  const wing = egg([0.0105, -0.026, 0.093 - plump], [0.0075, 0.0075, 0.0095])
  const socket = egg([0.031, 0.009, 0.097], [0.019, 0.0135, 0.02])
  const ball = egg([0.0305, 0.008, 0.0725], [0.0135, 0.012, 0.0125])
  const cheek = egg([0.036, -0.022, 0.0595], [0.021, 0.02, 0.0165])
  const lips = rod([0, -0.061, 0.0815], [0.015, -0.0615, 0.0745], 0.0085, 0.0055)
  const ear = egg([0.0765 * wide, 0.001, -0.01], [0.0085, 0.031, 0.0185])
  const shell = egg([0.0855 * wide, 0.004, -0.004], [0.0065, 0.019, 0.0105])
  return (x, y, z) => {
    const s = Math.abs(x)
    let d = join(skull(x, y, z), mask(x, y, z), 0.045)
    if (d > 0.06) return d - 0.015
    d = join(join(d, jaw(s, y, z), 0.03), chin(x, y, z), 0.022)
    d = join(join(join(d, flesh(s, y, z), 0.03), cheek(s, y, z), 0.03), brow(s, y, z), 0.018)
    d = join(join(without(d, socket(s, y, z), 0.014), ball(s, y, z), 0.003), nose(x, y, z), 0.014)
    d = join(join(d, wing(s, y, z), 0.005), lips(s, y, z), 0.009)
    return join(d, without(ear(s, y, z), shell(s, y, z), 0.006), 0.007)
  }
}

const most = (a: number, b: number, k: number) => -join(-a, -b, k)
function hairOf(cut: Cut, seed: number, wide: number, cell: number): Field {
  const plump = Math.max(0, cell - 0.02) * 0.4 // under a coarse skin thin hair would let the head through
  const skull = (t: number): Field => egg([0, 0.034, -0.014], [0.073 * wide + t + plump, 0.083 + t + plump, 0.092 + t + plump])
  /** Less than nothing where hair grows: behind the forehead and the temples, and over the nape. */
  const grows = (x: number, y: number, z: number, nape = -0.022) => most(z - 0.034 - 0.52 * y - 0.25 * Math.abs(x), nape + 0.42 * z - y, 0.012)
  const strands = (x: number, y: number, z: number, deep: number) => deep * (rough(Math.atan2(x, -z) * 7 + seed, y * 16, seed) - 0.5)
  const [close, full, thick, loose] = [skull(0.005), skull(0.019), skull(0.024), skull(0.038)]
  const short: Field = (x, y, z) => {
    const top = smooth(-0.01, 0.085, y)
    return most(close(x, y, z) * (1 - top) + full(x, y, z) * top + strands(x, y, z, 0.008 * top + 0.002), grows(x, y, z), 0.008)
  }
  if (cut === 'short') return short
  if (cut === 'bald') return (x, y, z) => most(most(close(x, y, z) + strands(x, y, z, 0.003), grows(x, y, z), 0.008), y - 0.045, 0.008)
  if (cut === 'curls') return (x, y, z) => most(loose(x, y, z) - 0.016 * (rough(x * 48 + seed, y * 48, z * 48) - 0.5), grows(x, y, z, -0.04), 0.014)
  if (cut === 'tail' || cut === 'bun') {
    const sleek: Field = (x, y, z) => most(skull(0.008)(x, y, z) + strands(x, y, z, 0.004), grows(x, y, z, -0.034), 0.008)
    const [up, down, knot] = [rod([0, 0.035, -0.1], [0, 0.018, -0.145], 0.014, 0.024), rod([0, 0.018, -0.145], [0.012, -0.165, -0.15], 0.026, 0.009), egg([0, 0.075, -0.1], [0.04, 0.037, 0.036])]
    return cut === 'bun' ? (x, y, z) => join(sleek(x, y, z), knot(x, y, z) + 0.005 * Math.sin(x * 160 + y * 110), 0.012) : (x, y, z) => join(sleek(x, y, z), join(up(x, y, z), down(x, y, z) + 0.004 * Math.sin(x * 260 + y * 20), 0.016), 0.012)
  }
  const face = egg([0, -0.04, 0.085], [0.06 * wide, 0.1, 0.066])
  const bell = egg([0, -0.02, -0.018], [0.096, 0.125, 0.104])
  const fall = egg([0, -0.13, -0.078], [0.088, 0.2, 0.042])
  return (x, y, z) => {
    let d = join(thick(x, y, z), bell(x, y, z), 0.03)
    if (cut === 'long') d = join(d, fall(x, y, z), 0.04)
    d += strands(x, y, z, 0.013)
    return most(without(d, face(x, y, z), 0.014), (cut === 'long' ? -0.3 : -0.108) - y, 0.014)
  }
}

/** A hand from its wrist: four fingers side by side and a thumb. */
function handOf(wrist: Point, arm: Point, way: Point, palm: Point, side: number, curl: number, plump: number): Field {
  const d = unit(way)
  const n = unit(add(palm, d, -dot(palm, d)))
  const s = cross(d, n).map((v) => v * side) as unknown as Point // towards the thumb
  const at = (along: number, over: number, up: number): Point => add(add(add(wrist, d, along), s, over), n, up)
  const parts: Field[] = [rod(add(wrist, arm, -0.05), at(0.012, 0, 0), 0.0245, 0.0235)]
  for (let i = 0; i < 4; i++) {
    const over = (1.5 - i) * 0.0195
    const [long, back] = [[0.072, 0.08, 0.075, 0.058][i], Math.abs(i - 1.2) * 0.004]
    parts.push(rod(at(0.012, over * 0.55, 0), at(0.088 - back, over, 0), 0.0165, 0.0115))
    let from = at(0.088 - back, over, 0)
    let turn = 0
    for (const [share, more] of [[0.46, 1.35], [0.31, 1.65], [0.23, 0.9]]) {
      turn += curl * more
      const to = add(add(from, d, Math.cos(turn) * long * share), n, Math.sin(turn) * long * share)
      parts.push(rod(from, to, plump, plump * 0.92))
      from = to
    }
  }
  const [root, knuckle] = [at(0.022, 0.022, 0.006), at(0.05, 0.047 - curl * 0.012, 0.016 + curl * 0.014)]
  parts.push(rod(root, knuckle, 0.0155, 0.0115), rod(knuckle, at(0.086 - curl * 0.006, 0.052 - curl * 0.036, 0.02 + curl * 0.03), 0.0112, 0.0095))
  return (x, y, z) => { let all = 1; for (const part of parts) all = join(all, part(x, y, z), 0.0045); return all }
}

const around = (points: readonly Point[], by: number): [Point, Point] => [[0, 1, 2].map((i) => Math.min(...points.map((p) => p[i])) - by) as unknown as Point, [0, 1, 2].map((i) => Math.max(...points.map((p) => p[i])) + by) as unknown as Point]

/** Somebody, laid in clay. `plum` and `cream` are the colours of their scarf, which the finish draws. */
export function guest(clay: Clay, who: Guest, { by, face = 1, legs: under = 1, most: widest = 0.058 }: Fineness) {
  const { top, colour, legs, denim, shoes = '#1d1b1b', skin, hair, cut, hat, hatColour = '#5b564c', scarf, shout, build = [1, 1, 1], hips = [0, 0.95, 0], lean = 0.04, aside = 0, hands, elbows = [[-0.4, 0, -1], [0.4, 0, -1]], feet = [[-0.11, 0.07, 0.03], [0.11, 0.07, -0.02]], look = [0, 0], seed = 1 } = who
  const grips = who.grips ?? [{ curl: 0.35 }, { curl: 0.35 }]
  const up = unit([Math.sin(aside), Math.cos(lean), Math.sin(lean)])
  const fore = unit(cross([1, 0, 0], up))
  const right = cross(up, fore)
  const on = (x: number, y: number, z: number): Point => add(add(add(hips, right, x), up, y), fore, z)
  const own = (x: number, y: number, z: number): Point => { const p: Point = [x - hips[0], y - hips[1], z - hips[2]]; return [dot(p, right), dot(p, up), dot(p, fore)] }
  const extra = EXTRA[top]
  const hem = HEMS[top]
  const ribbed = top === 'jumper' || top === 'hoodie' || top === 'puffer'

  // the trunk, from the hem to the neck
  const trunk = (more: number, folds: boolean): Field => (x, y, z) => {
    const [a, b, c] = own(x, y, z)
    let i = 1
    while (i < TRUNK.length - 1 && b > TRUNK[i][0]) i++
    const [p, q] = [TRUNK[i - 1], TRUNK[i]]
    const t = clamp((b - p[0]) / (q[0] - p[0]))
    const e = t * t * (3 - 2 * t) * 0.5 + t * 0.5
    const broad = b > 0.12 ? build[1] + (build[0] - build[1]) * smooth(0.12, 0.36, b) : build[2] + (build[1] - build[2]) * smooth(-0.06, 0.12, b)
    let wide = (p[1] + (q[1] - p[1]) * e) * broad + more
    let deep = (p[2] + (q[2] - p[2]) * e) * (0.5 + broad * 0.5) + more
    const from = c - p[3] - (q[3] - p[3]) * e
    if (folds && ribbed) { const tuck = 0.014 * (1 - smooth(hem + 0.05, hem + 0.085, b)); wide -= tuck; deep -= tuck }
    const r = Math.min(wide, deep) * 0.96
    const [m, n] = [Math.abs(a) - wide + r, Math.abs(from) - deep + r]
    let d = Math.hypot(Math.max(0, m), Math.max(0, n)) + Math.min(0, Math.max(m, n)) - r
    if (from < 0) d += 0.007 * Math.exp(-((a / 0.03) ** 2)) * smooth(-0.02, 0.1, b) * smooth(0.44, 0.3, b) // the hollow of the back
    if (folds && d < 0.06 && d > -0.05) {
      const slack = top === 'puffer' ? 0.004 : top === 'coat' ? 0.007 : 0.0115
      const waist = Math.exp(-(((b - hem - 0.13) / 0.1) ** 2))
      d += slack * (0.45 + waist) * (rough(a * 6 + seed, b * 19 + Math.abs(a) * 9 * (from < 0 ? 1 : -1), from * 5 + seed * 3) - 0.5)
      if (top === 'coat') d += 0.011 * smooth(0.02, -0.28, b) * Math.sin(Math.atan2(a, from) * 7 + seed)
      if (top === 'puffer') d -= 0.012 * Math.sqrt(Math.abs(Math.cos((b - hem) * Math.PI / 0.085))) - 0.006
    }
    return Math.max(d, folds ? hem - b : -0.2 - b, b - 0.5 - 0.25 * Math.max(0, -from))
  }
  // the arms; a shoulder rises with its arm
  const shoulders = ([0, 1] as const).map((i): Point => {
    const rest = on((i ? 1 : -1) * 0.168 * build[0], 0.428, -0.004)
    const lift = smooth(-0.1, 0.5, hands[i][1] - rest[1])
    return on((i ? 1 : -1) * (0.168 - 0.022 * lift) * build[0], 0.428 + 0.05 * lift, -0.004)
  })
  const quilt = top === 'puffer' ? 0.01 : 0
  const arms = ([0, 1] as const).map((i) => {
    const joints = [shoulders[i], bend(shoulders[i], hands[i], 0.283, elbows[i]), hands[i]] as const
    const thick = extra * 0.75
    return { joints, ...limb(joints, [0.058 + thick, 0.046 + thick, (ribbed ? 0.031 : 0.036) + thick * 0.8], { slack: top === 'puffer' ? 0.006 : top === 'coat' ? 0.016 : 0.0125, seed: seed * 7 + i * 3, quilt, end: -0.004 }) }
  })
  const yokes = shoulders.map((to, i) => rod(on((i ? 1 : -1) * 0.045, 0.488, -0.014), to, 0.046 + extra * 0.6, 0.06 + extra * 0.7))
  const body = trunk(extra, true)
  const hood = top === 'hoodie' ? egg([0, 0.455, -0.112], [0.125, 0.082, 0.062]) : null
  const pit = egg([0, 0.515, -0.1], [0.07, 0.035, 0.05])
  const coat: Field = (x, y, z) => {
    let d = body(x, y, z)
    for (let i = 0; i < 2; i++) {
      d = join(d, yokes[i](x, y, z), 0.035)
      const arm = arms[i].field(x, y, z)
      const from = Math.hypot(x - shoulders[i][0], y - shoulders[i][1], z - shoulders[i][2])
      d = join(d, arm, 0.006 + 0.05 * smooth(0.19, 0.03, from)) // no arm grows to the side it hangs by
    }
    if (hood && d < 0.2) {
      const p = own(x, y, z)
      d = join(d, without(hood(...p), pit(...p), 0.02) + 0.01 * (rough(p[0] * 15, p[1] * 26, seed) - 0.5), 0.014)
    }
    return d
  }

  // legs, bent or not, with the cloth gathered over the shoes
  const limbs = ([0, 1] as const).map((i) => {
    const way = i ? 1 : -1
    const hip = add(add(hips, right, way * 0.086 * build[2]), up, -0.03)
    const ankle = add(feet[i], [0, -0.015, 0])
    return { ankle, ...limb([hip, bend(hip, ankle, 0.437, [way * 0.12, 0.1, 1]), ankle], [0.092 * build[2], 0.066, 0.056], { slack: 0.014, seed: seed * 5 + i }) }
  })
  const seat = egg(add(hips, up, -0.02), [0.15 * build[2], 0.11, 0.108])
  const belt = Math.min(0.02, hem + 0.11)
  const trousers: Field = (x, y, z) => Math.max(join(join(limbs[0].field(x, y, z), seat(x, y, z), 0.03), limbs[1].field(x, y, z), 0.014), (x - hips[0]) * up[0] + (y - hips[1]) * up[1] + (z - hips[2]) * up[2] - belt)

  // the head, turned and tipped about the top of the neck
  const neck = on(0, 0.55, 0.005)
  const [round, tip] = [look[0] * Math.PI / 180, look[1] * Math.PI / 180]
  const [cr, sr, ct, st] = [Math.cos(round), Math.sin(round), Math.cos(tip), Math.sin(tip)]
  const inHead = (x: number, y: number, z: number): Point => {
    const [p, q, r] = [x - neck[0], y - neck[1], z - neck[2]]
    const front = r * cr + p * sr
    return [p * cr - r * sr, q * ct - front * st - 0.15, front * ct + q * st]
  }
  const outHead = ([p, q, r]: Point): Point => {
    const [y, z] = [(q + 0.15) * ct + r * st, r * ct - (q + 0.15) * st]
    return [neck[0] + p * cr + z * sr, neck[1] + y, neck[2] + z * cr - p * sr]
  }
  const slender = 0.94 + 0.06 * build[0]
  const skinCell = 0.0088 * by * face
  const features = faceOf(slender, skinCell)
  const throat = rod(on(0, 0.44, -0.02), outHead([0, -0.03, -0.022]), 0.058 * slender, 0.052 * slender)
  const head: Field = (x, y, z) => join(features(...inHead(x, y, z)), throat(x, y, z), 0.022)
  const hairCell = 0.0115 * by * Math.min(1.2, face)
  const locks = hairOf(cut, seed, slender, hairCell)
  const hairs: Field = (x, y, z) => { const p = inHead(x, y, z); return hat ? most(locks(...p), p[1] - (hat === 'cap' ? 0.058 + 0.1 * p[2] : 0.03 + 0.2 * p[2]), 0.01) : locks(...p) }

  const all = (x: number, y: number, z: number) => Math.min(coat(x, y, z), trousers(x, y, z), head(x, y, z), hairs(x, y, z))
  const KNIT = top === 'jumper' ? KIND.knit : top === 'denim' ? KIND.denim : top === 'shirt' ? KIND.check : KIND.plain
  /** Where a spot of the cloth is: about its sleeve or the trunk, and how far from the cuff or the hem. */
  const sleeve = (x: number, y: number, z: number) => {
    const [l, r] = arms.map((arm) => { const { upper, fore } = arm.where(x, y, z); return Math.min(upper, fore) })
    return Math.min(l, r) + 0.02 * smooth(0.12, 0, Math.min(...shoulders.map((to) => Math.hypot(x - to[0], y - to[1], z - to[2])))) < body(x, y, z) ? (l < r ? 1 : 2) : 0
  }
  const sewn = (x: number, y: number, z: number, part: number): Point => {
    const [a, b, c] = own(x, y, z)
    if (!part) return [a, b - hem, c]
    const arm = arms[part - 1].where(x, y, z)
    return [arm.in, arms[part - 1].long - arm.along, arm.to]
  }
  clay.lay(coat, ...around([on(-0.24, hem - 0.01, -0.18), on(0.24, hem - 0.01, 0.18), on(0, 0.56, -0.16), on(-0.2, 0.5, 0), on(0.2, 0.5, 0), ...arms.flatMap(({ joints }) => joints)], 0.085), Math.min(widest, 0.0215 * by), { colour, kind: KNIT, spot: sewn, part: sleeve }, all)
  clay.lay(trousers, ...around([add(hips, [-0.18, 0.12, -0.14]), add(hips, [0.18, 0, 0.14]), ...limbs.flatMap(({ ankle }) => [ankle]), ...[0, 1].map((i) => bend(add(hips, right, i ? 0.09 : -0.09), feet[i], 0.437, [0, 0.1, 1]))], 0.1), Math.min(0.074, 0.029 * by * under), { colour: legs, kind: denim ? KIND.denim : KIND.plain, spot: (x, y, z) => [x, y + 9, z] }, all)
  for (const { ankle: [u, v, w] } of limbs) {
    const sole = (x: number, y: number, z: number) => Math.max(join(rod([u, v - 0.012, w - 0.02], [u * 1.06, v - 0.022, w + 0.13], 0.046, 0.04)(x, y, z), rod([u, v + 0.03, w], [u, v - 0.01, w + 0.03], 0.045, 0.045)(x, y, z), 0.03), v - 0.055 - y)
    clay.lay(sole, [u - 0.08, v - 0.08, w - 0.09], [u + 0.08, v + 0.07, w + 0.2], Math.min(0.045, 0.018 * by * under), { colour: shoes, kind: KIND.leather }, all)
  }
  // the head and the hands
  const box = (low: Point, high: Point) => around([0, 1].flatMap((a) => [0, 1].flatMap((b) => [0, 1].map((c) => outHead([a ? high[0] : low[0], b ? high[1] : low[1], c ? high[2] : low[2]])))), 0.012)
  const covered = (x: number, y: number, z: number) => Math.min(hairs(x, y, z), coat(x, y, z), head(x, y, z))
  clay.lay(head, ...box([-0.09, -0.2, -0.11], [0.09, 0.12, 0.12]), skinCell, { colour: skin, kind: shout ? KIND.shout : KIND.face, spot: inHead }, covered)
  {
    const [low, back] = [cut === 'long' ? -0.33 : cut === 'tail' ? -0.18 : -0.12, cut === 'tail' ? -0.18 : -0.13]
    clay.lay(hairs, ...box([-0.12, low, back], [0.12, 0.165, 0.11]), hairCell, { colour: hair, kind: KIND.hair, spot: inHead }, covered)
  }
  if (hat) {
    const [dome, peak, pom, wool, turnUp] = [egg([0, 0.072, -0.012], [0.096, 0.056, 0.122]), egg([0, 0.058, 0.088], [0.072, 0.014, 0.052]), egg([0, 0.168, -0.02], [0.037, 0.034, 0.037]), egg([0, 0.034, -0.014], [0.09, 0.106, 0.109]), egg([0, 0.034, -0.014], [0.099, 0.112, 0.118])]
    const shape: Field = (a, b, c) => hat === 'cap'
      ? join(most(dome(a, b, c) + 0.004 * Math.cos(Math.atan2(a, c) * 4), 0.05 + 0.1 * c - b, 0.008), peak(a, b + (c - 0.09) * 0.25, c), 0.008)
      : join(Math.min(most(wool(a, b, c), 0.03 + 0.2 * c - b, 0.006), most(most(turnUp(a, b, c), 0.02 + 0.2 * c - b, 0.01), b - 0.068 - 0.2 * c, 0.01)), pom(a, b, c) + 0.012 * (rough(a * 130, b * 130, c * 130) - 0.5), 0.006)
    const over = Math.max(0, hairCell - 0.016) * 0.5 // it stays over the hair, however coarse both are
    clay.lay((x, y, z) => shape(...inHead(x, y, z)) - over, ...box([-0.13, 0, -0.15], [0.13, 0.215, 0.16]), 0.0125 * by, { colour: hatColour, kind: hat === 'cap' ? KIND.plain : KIND.scarf, spot: (x, y, z) => { const p = inHead(x, y, z); return hat === 'cap' ? p : [p[0], p[1] + 0.005, p[2]] } }, covered)
  }
  ;([0, 1] as const).forEach((i) => {
    const { curl, way = arms[i].wrist, palm = [i ? -1 : 1, 0, 0] } = grips[i]
    const hand = handOf(hands[i], arms[i].wrist, way, palm, i ? 1 : -1, curl, by > 1.5 ? 0.0115 : 0.0092)
    const far = add(hands[i], unit(way), 0.1)
    clay.lay(hand, ...around([hands[i], far], 0.085), Math.min(widest * 0.36, 0.0078 * by * Math.min(1, face * 1.25)), { colour: skin, kind: KIND.skin }, (x, y, z) => Math.min(all(x, y, z), hand(x, y, z)))
  })
  collar()
  if (scarf) wrapped()

  /** What stands or lies about the neck: of a coat and a shirt it turns down, of a jumper it is a ribbed roll. */
  function collar() {
    const [n, deep] = [by > 1.5 ? 10 : 18, top === 'hoodie' || top === 'jumper' ? 0 : 1]
    const roll: [number, number][] = deep ? (top === 'puffer' ? [[0.078, 0.47], [0.073, 0.555], [0.08, 0.57], [0.096, 0.562], [0.104, 0.47]] : [[0.064, 0.47], [0.063, 0.542], [0.068, 0.552], [0.076, 0.545], [0.1, 0.478], [0.096, 0.472]]) : [[0.062, 0.47], [0.06, 0.524], [0.066, 0.536], [0.076, 0.526], [0.084, 0.48]]
    const rows = roll.map(([r, h]) => Array.from({ length: n + 1 }, (_, j) => {
      const t = j / n * Math.PI * 2 // from the front round by the left
      const open = deep * Math.max(0, Math.cos(t)) ** 2
      return on(-Math.sin(t) * r * (1 + 0.08 * slender), h - 0.045 * Math.cos(t) - 0.02 * open, -0.012 + Math.cos(t) * r * (1 + 0.1 * open))
    }))
    clay.cloth(rows, colour, KNIT === KIND.knit ? KIND.knit : KIND.plain, (i, j) => [Math.sin(j / n * 2 * Math.PI) * 0.07, i * 0.012, Math.cos(j / n * 2 * Math.PI) * 0.07], { shade: (i) => (i === 0 ? 0.35 : i === roll.length - 1 ? 0.7 : 0.95) })
  }

  /** Twice round the neck, and its ends down the chest, the back, or one of each. */
  function wrapped() {
    const ring = (x: number, y: number, z: number, turn: number) => {
      const [a, b, c] = own(x, y, z)
      const t = Math.atan2(-a, -c - 0.012)
      const [r, h] = [Math.hypot(a, c + 0.012) - 0.094 - turn * 0.008, b - 0.508 + turn * 0.034 + (0.032 - turn * 0.012) * -Math.cos(t) - 0.01 * Math.sin(t * 2 + turn * 2)]
      const [p, q] = [Math.max(0, Math.abs(r) - 0.005), Math.max(0, Math.abs(h) - 0.022)]
      return Math.hypot(p, q) - 0.0165 + 0.0055 * Math.cos(h * 2 * Math.PI / 0.024 + t * 1.5 + turn) * smooth(0, 0.01, r + 0.008)
    }
    const wrap: Field = (x, y, z) => Math.min(ring(x, y, z, 0), ring(x, y, z, 1))
    clay.lay(wrap, ...around([on(-0.1, 0.5, -0.1), on(0.1, 0.5, 0.1), on(0, 0.5, -0.1), on(0, 0.5, 0.1)], 0.06), 0.0115 * by, { colour: '#4a2360', kind: KIND.scarf, spot: (x, y, z) => { const [a, , c] = own(x, y, z); return [0, (Math.atan2(-a, -c - 0.012) / Math.PI + 1) * 0.32, 0] } }, (x, y, z) => Math.min(wrap(x, y, z), covered(x, y, z)))
    const ends: [number, number, number, number][] = scarf === 'front' ? [[-0.062, 1, 0.52, 1], [0.07, 1, 0.43, 2]] : scarf === 'back' ? [[-0.06, -1, 0.5, 3], [0.055, -1, 0.42, 4]] : [[-0.064, 1, 0.5, 1], [0.05, -1, 0.5, 3]]
    for (const [a, side, long, n] of ends) {
      tail(clay, (s, t) => { // it lies on the cloth, which is asked where it is
        const b = 0.5 - s * long
        const x = a * (1 + s * 0.35) + (t - 0.5) * 0.15 * (0.72 + 0.28 * smooth(0, 0.25, s))
        let p = on(x, b, side * 0.3)
        for (let i = 0; i < 9; i++) p = add(p, fore, -side * Math.max(0, coat(...p) - 0.006) * 0.8)
        return add(p, fore, side * (0.006 + 0.01 * (1 - smooth(0, 0.3, s)) + 0.006 * Math.sin(t * 9 + n + s * 4)))
      }, long, side > 0, by)
    }
  }
}

/** A length of knitted scarf over a sheet given by how far along it and across it, 0 to 1, with a fringe at its end. */
export function tail(clay: Clay, at: (along: number, across: number) => Point, long: number, flip: boolean, by: number, fringes: readonly (0 | 1)[] = [1]) {
  const [n, m] = [Math.max(5, Math.round(long / 0.035 / by)), by > 1.5 ? 4 : 7]
  const across = (j: number) => (flip ? j / m : 1 - j / m)
  // rows go down it, so that its front is seen with them turned over
  clay.cloth(Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => at(1 - i / n, across(j)))), '#4a2360', KIND.scarf, (i, j) => [across(j) * 0.15, (1 - i / n) * long, 0], { thick: 0.011 })
  const tufts = by > 1.5 ? 7 : 13
  for (const end of fringes) for (let i = 0; i < tufts; i++) {
    const t = (i + 0.5) / tufts
    const [root, before] = [at(end, t), at(end ? 0.96 : 0.04, t)]
    const way = unit(less(root, before))
    const aside = unit(less(at(end, Math.min(1, t + 0.05)), at(end, Math.max(0, t - 0.05))))
    const tip = add(add(add(root, way, 0.03), [0, -0.025, 0]), aside, 0.005 * Math.sin(i * 2.4))
    const w = 0.0042
    const rows = [[add(tip, aside, -w * 0.5), add(tip, aside, w * 0.5)], [add(root, aside, -w), add(root, aside, w)]]
    clay.cloth(flip ? rows : rows.map((row) => [...row].reverse()), '#4a2360', KIND.scarf, () => [0, end ? long - 0.01 : 0.01, 0], { thick: 0.004 })
  }
}
