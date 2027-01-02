import { Color, Matrix4, PlaneGeometry, Vector3 } from 'three'
import type { Point } from '../../kit/building/Faces'
import { chance, type Random } from '../../kit/random'
import { fromGeometry, type Shape, shapeOf, values } from '../../kit/shape'
import type { Work } from '../kind'
import { VIEWS } from './measures'

// Everybody in evening dress. Each has a stance and a dress of their own, is drawn round their own bones, and all are one shape, so that the
// whole crowd is drawn in one go. Those who stand near a place to look from have fingers and folds; those far off are a few faces. They face
// the way v grows. Nobody in particular.

/** A place on a limb: its middle, and half its width across and fore and aft. */
type Ring = readonly [x: number, y: number, z: number, wide: number, deep: number]
/** 0 for a few faces, 2 for somebody one could talk to. */
type Fine = 0 | 1 | 2

const mix = (p: Point, q: Point, t: number): Point => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]
const less = (p: Point, q: Point): Point => [p[0] - q[0], p[1] - q[1], p[2] - q[2]]
const along = (p: Point, way: Point, far: number): Point => [p[0] + way[0] * far, p[1] + way[1] * far, p[2] + way[2] * far]
const unit = (p: Point): Point => {
  const long = Math.hypot(...p) || 1
  return [p[0] / long, p[1] / long, p[2] / long]
}
const crossed = (a: Point, b: Point): Point => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]

/** Where an elbow or a knee is, between two ends, bent towards `pole`. */
function joint(from: Point, to: Point, upper: number, lower: number, pole: Point): Point {
  const way = less(to, from)
  const far = Math.min(Math.hypot(...way), (upper + lower) * 0.999)
  const w = unit(way)
  const a = (upper ** 2 - lower ** 2 + far ** 2) / (2 * far)
  const out = Math.sqrt(Math.max(0, upper ** 2 - a ** 2))
  const dot = pole[0] * w[0] + pole[1] * w[1] + pole[2] * w[2]
  return along(along(from, w, a), unit([pole[0] - w[0] * dot, pole[1] - w[1] * dot, pole[2] - w[2] * dot]), out)
}

/** Gathers skins and patches. Whatever is added stands where `frame` puts it, and is lit as the round thing it is. */
class Body {
  readonly position: number[] = []
  readonly normal: number[] = []
  readonly colour: number[] = []
  readonly index: number[] = []
  frame = new Matrix4()
  private readonly at = new Vector3()

  private corner([x, y, z]: Point, { r, g, b }: Color) {
    this.at.set(x, y, z).applyMatrix4(this.frame)
    this.position.push(this.at.x, this.at.y, this.at.z)
    this.normal.push(0, 0, 0)
    this.colour.push(r, g, b)
    return this.position.length / 3 - 1
  }

  /** Faces over corners just added, which are lit as one smooth skin. */
  private skin(faces: readonly number[]) {
    const { position: p, normal: n } = this
    for (let i = 0; i < faces.length; i += 3) {
      const [a, b, c] = [faces[i] * 3, faces[i + 1] * 3, faces[i + 2] * 3]
      const out = crossed([p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]], [p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]])
      for (const at of [a, b, c]) for (const axis of [0, 1, 2]) n[at + axis] += out[axis]
    }
    for (const i of new Set(faces)) {
      const long = Math.hypot(n[i * 3], n[i * 3 + 1], n[i * 3 + 2]) || 1
      for (const axis of [0, 1, 2]) n[i * 3 + axis] /= long
    }
    for (const i of faces) this.index.push(i)
  }

  /** Skin drawn over rings, closed at both ends. `fold` moves a ring's corners in and out, and `tone` darkens or lightens them, by the angle from before and the number of the ring. */
  limb(rings: readonly Ring[], colour: string, sides: number, { fold, tone }: { fold?: (angle: number, ring: number) => number; tone?: (angle: number, ring: number) => number } = {}) {
    const plain = new Color(colour)
    const shade = new Color()
    const first = this.position.length / 3
    rings.forEach(([x, y, z, wide, deep], i) => {
      const [before, after] = [rings[Math.max(0, i - 1)], rings[Math.min(i + 1, rings.length - 1)]]
      const way = unit([after[0] - before[0], after[1] - before[1], after[2] - before[2]])
      const fore = unit(Math.abs(way[0]) > 0.92 ? crossed(way, [0, -Math.sign(way[0]), 0]) : crossed([1, 0, 0], way))
      const across = crossed(way, fore)
      for (let n = 0; n < sides; n++) {
        const a = n / sides * Math.PI * 2
        const by = fold ? fold(a, i) : 1
        const [s, c] = [Math.sin(a) * wide * by, Math.cos(a) * deep * by]
        shade.copy(plain).multiplyScalar(tone ? tone(a, i) : 1)
        this.corner([x + across[0] * s + fore[0] * c, y + across[1] * s + fore[1] * c, z + across[2] * s + fore[2] * c], shade)
      }
    })
    const faces: number[] = []
    for (let i = 0; i + 1 < rings.length; i++) for (let n = 0; n < sides; n++) {
      const [a, b] = [first + i * sides + n, first + i * sides + (n + 1) % sides]
      faces.push(a, b, a + sides, b, b + sides, a + sides)
    }
    for (const [i, end] of [[0, -1], [rings.length - 1, 1]] as const) {
      const from = first + i * sides
      for (let n = 1; n + 1 < sides; n++) faces.push(...(end < 0 ? [from, from + n + 1, from + n] : [from, from + n, from + n + 1]))
    }
    this.skin(faces)
  }

  /** A sheet of rows of corners, each row from left to right as seen from outside, the lowest first. */
  sheet(rows: readonly (readonly Point[])[], colour: string, tone?: (row: number, n: number) => number) {
    const plain = new Color(colour)
    const shade = new Color()
    const all = rows.map((row, i) => row.map((at, n) => this.corner(at, shade.copy(plain).multiplyScalar(tone ? tone(i, n) : 1))))
    const faces: number[] = []
    for (let i = 0; i + 1 < all.length; i++) for (let n = 0; n + 1 < all[i].length; n++) {
      const [a, b, c, d] = [all[i][n], all[i][n + 1], all[i + 1][n + 1], all[i + 1][n]]
      faces.push(a, b, c, a, c, d)
    }
    this.skin(faces)
  }

  box([x0, y0, z0]: Point, [x1, y1, z1]: Point, colour: string) {
    const side = (a: Point, b: Point, c: Point, d: Point) => this.sheet([[a, b], [d, c]], colour)
    side([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1])
    side([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0])
    side([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1])
    side([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0])
    side([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0])
    side([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1])
  }

  shape = (): Shape => shapeOf({ position: values(this.position, 3), normal: values(this.normal, 3), color: values(this.colour, 3) }, this.index)
}

/** What somebody is doing. Hands and feet are given for the side of x above nought first. */
export type Pose = 'rest' | 'pocket' | 'clasp' | 'clutch' | 'talk' | 'wave' | 'walk' | 'climb' | 'lead' | 'held' | 'camera' | 'high' | 'kneel' | 'lean' | 'sit'
interface Stance {
  hands: readonly [Point, Point]
  /** Where each foot stands, and how far its heel is up. */
  feet: readonly [readonly [x: number, z: number, y?: number, heel?: number], readonly [x: number, z: number, y?: number, heel?: number]]
  /** The hip that carries the weight is out to this side, by so much. */
  sway?: number
  /** Metres the head is forward of the hips, and how much lower the hips are than in somebody upright. */
  lean?: number
  low?: number
}
const HANGING: Point = [0.265, 0.84, 0.06]
const STANCES: Record<Pose, Stance> = {
  rest: { hands: [HANGING, [-0.25, 0.85, 0.09]], feet: [[0.1, 0], [-0.13, 0.09]], sway: 0.035 },
  pocket: { hands: [[0.2, 0.93, 0.09], [-0.255, 0.84, 0.06]], feet: [[0.14, 0.1], [-0.09, 0]], sway: -0.035 },
  clasp: { hands: [[0.045, 0.99, 0.18], [-0.04, 0.965, 0.175]], feet: [[0.1, 0.02], [-0.1, 0]], sway: 0.015 },
  clutch: { hands: [[0.09, 1.07, 0.21], [-0.24, 0.86, 0.08]], feet: [[0.08, 0], [-0.1, 0.08]], sway: 0.045 },
  talk: { hands: [[0.24, 1.2, 0.3], [-0.19, 0.94, 0.09]], feet: [[0.12, 0.05], [-0.1, -0.02]], sway: -0.03 },
  wave: { hands: [[0.36, 1.86, 0.12], [-0.25, 0.86, 0.05]], feet: [[0.1, 0], [-0.12, 0.08]], sway: 0.03 },
  walk: { hands: [[0.24, 0.88, 0.2], [-0.25, 0.87, -0.12]], feet: [[0.09, -0.24, 0, 0.1], [-0.08, 0.24, 0, 0]], low: 0.03, lean: 0.03 },
  climb: { hands: [[0.24, 0.9, 0.16], [-0.25, 0.86, -0.06]], feet: [[0.09, -0.06, 0, 0.05], [-0.09, 0.3, 0.16, 0]], low: 0.02, lean: 0.07 },
  lead: { hands: [[0.17, 1.08, 0.2], [-0.25, 0.86, 0.02]], feet: [[0.09, -0.06, 0, 0.05], [-0.09, 0.3, 0.16, 0]], low: 0.02, lean: 0.05 },
  held: { hands: [[0.235, 0.88, 0.1], [-0.27, 1.06, 0.14]], feet: [[0.09, 0], [-0.1, 0.1]], sway: 0.03, lean: 0.03 },
  camera: { hands: [[0.075, 1.555, 0.23], [-0.05, 1.53, 0.32]], feet: [[0.16, -0.06], [-0.14, 0.14]], lean: 0.05, low: 0.02 },
  high: { hands: [[0.09, 1.93, 0.22], [-0.08, 1.92, 0.24]], feet: [[0.13, -0.05], [-0.13, 0.08]], lean: 0.02 },
  kneel: { hands: [[0.075, 1.555, 0.23], [-0.05, 1.53, 0.32]], feet: [[0.14, -0.38, 0.02, 0.12], [-0.13, 0.16]], lean: 0.06, low: 0.44 },
  sit: { hands: [[0.12, 1.04, 0.36], [-0.11, 1.02, 0.34]], feet: [[0.12, 0.5], [-0.1, 0.42]], low: 0.39, lean: -0.05 },
  lean: { hands: [[0.075, 1.555, 0.23], [-0.05, 1.53, 0.32]], feet: [[0.2, -0.16], [-0.16, 0.22]], lean: 0.17, low: 0.1 },
}

interface Looks {
  skin: string
  hair: string
  /** 0 to 4: for him short, swept back, curly, grey and thin, shaven; for her a knot, long, short, up, long over one shoulder. */
  cut: number
  coat: string
  /** Her dress, in place of trousers and a jacket: straight, wide from the waist, or close and wide at the foot. */
  gown?: 'straight' | 'wide' | 'flared'
  shirt?: string
  legs?: string
  cap?: string
  train?: boolean
  /** A jacket without a bow tie. */
  plain?: boolean
  pose: Pose
  /** How far the head turns and nods, in radians. */
  look: number
  nod: number
  fine: Fine
}

/** Heights of a head above its chin: half its width, and how far it reaches before its middle and behind. */
const HEAD: readonly [up: number, wide: number, fore: number, back: number][] = [
  [-0.006, 0.02, 0.066, 0.01], [0.006, 0.033, 0.081, 0.03], [0.03, 0.05, 0.087, 0.05], [0.058, 0.059, 0.089, 0.068], [0.095, 0.067, 0.089, 0.085], [0.13, 0.071, 0.085, 0.094], [0.155, 0.073, 0.09, 0.097], [0.185, 0.071, 0.082, 0.094], [0.21, 0.06, 0.062, 0.08], [0.228, 0.037, 0.034, 0.05], [0.236, 0.01, 0.008, 0.014],
]
const thinned = <T>(list: readonly T[], fine: Fine): T[] => (fine ? [...list] : list.filter((_, i) => i % 2 === 0 || i === list.length - 1))

/** Of a limb that is drawn with fewer rings, those where it bends. */
const bends = <T>(list: readonly T[], fine: Fine, keep: readonly number[]): T[] => (fine > 1 ? [...list] : keep.map((i) => list[i]))

function head(body: Body, { skin, hair, cut, gown, cap, fine }: Looks) {
  const sides = [6, 9, 14][fine]
  const point = (up: number, wide: number, fore: number, back: number, a: number, out = 0): Point => [Math.sin(a) * (wide + out), up, Math.cos(a) * ((Math.cos(a) > 0 ? fore : back) + out)]
  const round = (rows: readonly (readonly [number, number, number, number])[], from: (row: number) => number, colour: string, out: (row: number, a: number) => number, steps = sides, tone?: (row: number, n: number) => number) =>
    body.sheet(rows.map(([up, wide, fore, back], row) => Array.from({ length: steps + 1 }, (_, n) => {
      const a = from(row) + (Math.PI * 2 - from(row) * 2) * n / steps
      return point(up, wide, fore, back, a, out(row, a))
    })), colour, tone)
  round(fine > 1 ? HEAD : thinned(HEAD, 0), () => 0, skin, () => 0, sides)
  const before = (up: number, x: number, out: number): Point => {
    const i = Math.max(1, HEAD.findIndex(([y]) => y >= up))
    const [[y0, w0, f0], [y1, w1, f1]] = [HEAD[i - 1], HEAD[i]]
    const t = (up - y0) / (y1 - y0)
    const [w, f] = [w0 + (w1 - w0) * t, f0 + (f1 - f0) * t]
    return [x, up, f * Math.sqrt(Math.max(0, 1 - (x / w) ** 2)) + out]
  }
  const tint = (colour: string, by: number) => `#${new Color(colour).multiplyScalar(by).getHexString()}`
  // a nose, which with the shade of the eyes and a mouth is enough for a face to look one way
  body.limb([[0, 0.14, 0.082, 0.007, 0.008], [0, 0.115, 0.093, 0.009, 0.011], [0, 0.096, 0.1, 0.0125, 0.0125], [0, 0.087, 0.092, 0.0135, 0.009]], skin, fine ? 6 : 4)
  const patch = (up: number, x: number, w: number, h: number, colour: string, out = 0.0015, tilt = 0) => {
    const at = (p: number, q: number) => before(up + q * h + p * tilt, x + p * w, out)
    if (fine < 2) body.sheet([[at(-1, -1), at(1, -1)], [at(-1, 1), at(1, 1)]], colour)
    else body.sheet([[at(-0.5, -1), at(0.5, -1)], [at(-1, 0), at(1, 0)], [at(-0.5, 1), at(0.5, 1)]], colour)
  }
  for (const side of [-1, 1]) {
    patch(0.13, side * 0.031, 0.018, 0.0085, tint(skin, fine ? 0.62 : 0.35))
    if (!fine) continue
    if (fine > 1) patch(0.1285, side * 0.031, 0.012, 0.0042, '#cfc6bd', 0.0026)
    patch(0.1285, side * 0.031, fine > 1 ? 0.0052 : 0.009, 0.0046, '#1c1210', 0.0034)
    if (fine) patch(0.147, side * 0.033, 0.017, 0.0026, tint(hair, 0.8), 0.003, side * -0.002)
    if (fine > 1) body.limb([[side * 0.069, 0.098, -0.004, 0.005, 0.009], [side * 0.077, 0.115, -0.008, 0.007, 0.015], [side * 0.079, 0.138, -0.012, 0.006, 0.014]], skin, 5)
    if (fine > 1 && gown) body.limb([[side * 0.074, 0.07, -0.002, 0.005, 0.005], [side * 0.073, 0.086, -0.002, 0.003, 0.003]], '#e9e2cf', 4)
  }
  patch(0.056, 0, 0.022, 0.0052, gown ? '#7d2630' : tint(skin, 0.66), 0.002)
  if (fine > 1) patch(0.063, 0, 0.018, 0.0032, gown ? '#96333b' : tint(skin, 0.74), 0.0035)

  // hair: a skin over the back and the crown that leaves the face free, thicker where it is fuller
  const SHORN = cut === 4 && !gown
  const full = gown ? [0.016, 0.02, 0.022, 0.024, 0.02][cut % 5] : [0.012, 0.017, 0.022, 0.008, 0.004][cut % 5]
  const from = gown ? 0.05 : 0.075
  const rows = [...thinned(HEAD.filter(([up]) => up >= from), fine > 1 ? 2 : 0), [0.236 + full * 0.9, 0.001, 0.001, 0.001] as const]
  const strands = (_: number, n: number) => 0.86 + 0.28 * Math.abs(Math.sin(n * 2.7 + cut))
  const brow = (up: number) => (up > 0.19 ? Math.max(0, 0.7 - (up - 0.19) * 45) : up > 0.165 ? 0.92 : up > 0.12 ? 1.28 : gown ? 1.5 : 1.72)
  if (!cap || gown) round(rows, (row) => (cut === 3 && !gown ? brow(rows[row][0] - 0.02) : brow(rows[row][0])), SHORN ? tint(skin, 0.7) : hair, (row, a) => (rows[row][0] > 0.237 ? 0 : rows[row][0] > 0.232 ? full * 1.3 : full * (gown || rows[row][0] > 0.14 ? 1 : 0.5)) * (1 + (cut === 2 ? 0.45 * Math.sin(a * 9 + row * 2) : 0.12 * Math.sin(a * 7 + row))) * (Math.abs(Math.sin(a / 2)) < Math.sin(brow(rows[row][0]) / 2) + 0.02 ? 0.35 : 1), sides, strands)
  else round(HEAD.slice(4, 8), () => 1.6, hair, () => 0.008, sides, strands)
  if (gown && (cut === 0 || cut === 3)) { // a knot low at the back, or up on the crown
    const [y, z, r] = cut ? [0.235, -0.055, 0.05] : [0.085, -0.115, 0.043]
    body.limb([[0, y - r, z, 0.012, 0.012], [0, y - r * 0.6, z, r * 0.85, r * 0.75], [0, y, z - 0.004, r, r * 0.9], [0, y + r * 0.6, z, r * 0.8, r * 0.7], [0, y + r, z, 0.012, 0.012]], hair, fine ? 8 : 5, { tone: (a, i) => 0.85 + 0.3 * Math.abs(Math.sin(a * 2 + i)) })
  } else if (gown && cut !== 2) { // or down the back, or over one shoulder
    const over = cut === 4 ? 1 : 0
    body.limb([[0, 0.13, -0.05, 0.085, 0.066], [over * 0.02, 0.05, -0.052, 0.09, 0.062], [over * 0.05, -0.02, -0.055 + over * 0.02, 0.088 - over * 0.02, 0.05], [over * 0.09, -0.1, -0.07 + over * 0.09, 0.085 - over * 0.035, 0.036], [over * 0.1, -0.19, -0.085 + over * 0.17, 0.07 - over * 0.03, 0.028], [over * 0.1, -0.27, -0.09 + over * 0.2, 0.03, 0.015]], hair, fine ? 10 : 6, { fold: (a, i) => 1 + 0.08 * Math.sin(a * 5 + i * 1.4), tone: (a) => 0.84 + 0.3 * Math.abs(Math.sin(a * 4)) })
  }
  if (cap) {
    body.limb([[0, 0.165, 0, 0.08, 0.1], [0, 0.195, 0, 0.083, 0.104], [0, 0.235, 0.004, 0.118, 0.135], [0, 0.256, -0.004, 0.1, 0.112]], cap, sides)
    body.sheet([[[-0.055, 0.158, 0.145], [0, 0.152, 0.162], [0.055, 0.158, 0.145]], [[-0.07, 0.174, 0.07], [0, 0.176, 0.1], [0.07, 0.174, 0.07]]], '#111318')
  }
}

/** A hand at the end of an arm, its fingers a little bent towards `palm`. */
function hand(body: Body, wrist: Point, way: Point, palm: Point, skin: string, fine: Fine, open = 0.35) {
  const across = unit(crossed(way, palm))
  const into = unit(crossed(across, way))
  const at = (far: number, side: number, bend = 0) => along(along(along(wrist, way, far), across, side), into, bend)
  if (!fine) return body.limb([[...wrist, 0.03, 0.03], [...at(0.07, 0, 0.004), 0.042, 0.034], [...at(0.14, 0, 0.02), 0.012, 0.012]], skin, 3)
  if (fine < 2) return body.limb([[...wrist, 0.026, 0.026], [...at(0.06, 0, 0.004), 0.036, 0.03], [...at(0.12, 0, 0.016), 0.03, 0.026], [...at(0.16, 0, 0.035), 0.012, 0.012]], skin, 5)
  // the palm is flat, so it is drawn as two rows of round things side by side
  for (const side of [-0.02, 0, 0.02]) body.limb([[...wrist, 0.02, 0.02], [...at(0.045, side, 0.002), 0.018, 0.018], [...at(0.088, side * 1.25, 0.004), 0.015, 0.015]], skin, 5)
  ;[[-0.03, 0.062], [-0.011, 0.074], [0.01, 0.07], [0.029, 0.055]].forEach(([side, long], i) => {
    const bent = open * (1 + i * 0.12)
    body.limb([[...at(0.08, side, 0.003), 0.0105, 0.0105], [...at(0.08 + long * 0.55, side * 1.08, 0.004 + long * bent * 0.5), 0.0092, 0.0092], [...at(0.08 + long * (1 - bent * 0.3), side * 1.1, long * bent * 1.7), 0.006, 0.006]], skin, 5)
  })
  body.limb([[...at(0.022, -0.022, 0.008), 0.012, 0.012], [...at(0.055, -0.043, 0.022), 0.0105, 0.0105], [...at(0.085, -0.046, 0.034), 0.006, 0.006]], skin, 5)
}

/** Somebody 1.78 m tall. */
function somebody(body: Body, looks: Looks) {
  const { skin, coat, gown, shirt = '#e9e7e2', legs = '#15161b', cap, train, plain, pose, look, nod, fine } = looks
  const sides = [5, 8, 14][fine]
  const few = [3, 5, 9][fine]
  const { hands, feet, sway = 0, lean = 0, low = 0 } = STANCES[pose]
  const HIP = 0.93
  /** Where the spine is at a height of somebody upright: the hips out to one side, the head over the feet again, and all of it bent forward. */
  const spine = (y: number): Point => {
    const t = Math.max(0, (y - HIP) / (1.7 - HIP))
    return [sway * (y < HIP ? 1 : Math.cos(t * Math.PI * 0.62)), y - low - lean * lean * t, lean * t ** 1.2] // leaning back is less than nought
  }
  const ring = (y: number, wide: number, deep: number, z = 0): Ring => {
    const [x, h, lay] = spine(y)
    return [x, h, lay + z, wide, deep]
  }
  const cloth = (rings: Ring[]) => thinned(rings, fine)

  const torso: Ring[] = gown
    ? [ring(0.92, 0.172, 0.135, -0.008), ring(1, 0.15, 0.115), ring(1.09, 0.121, 0.094, 0.002), ring(1.17, 0.128, 0.102, 0.006), ring(1.25, 0.146, 0.118, 0.014), ring(1.32, 0.15, 0.104, 0.01)]
    : [ring(0.79, 0.185, 0.128, -0.004), ring(0.9, 0.184, 0.13, -0.004), ring(1, 0.172, 0.121), ring(1.1, 0.166, 0.116, 0.003), ring(1.22, 0.182, 0.124, 0.007), ring(1.33, 0.197, 0.122, 0.003), ring(1.4, 0.193, 0.106, -0.004), ring(1.445, 0.155, 0.086, -0.01), ring(1.475, 0.096, 0.07, -0.012), ring(1.505, 0.062, 0.06, -0.006)]
  /** A spot on the front of what somebody wears. */
  const front = (y: number, x: number, out: number): Point => {
    const i = Math.max(1, torso.findIndex((each) => each[1] >= y - low))
    const [a, b] = [torso[i - 1], torso[i]]
    const t = Math.min(1, Math.max(0, (y - low - a[1]) / (b[1] - a[1])))
    const [cx, cz, w, d] = [0, 2, 3, 4].map((n) => a[n] + (b[n] - a[n]) * t)
    return [cx + x, y - low, cz + d * Math.sqrt(Math.max(0, 1 - (x / w) ** 2)) + out]
  }

  if (gown) {
    const [hem, knee, thigh] = { straight: [0.235, 0.17, 0.172], wide: [0.43, 0.32, 0.235], flared: [0.36, 0.142, 0.168] }[gown]
    const folds = gown === 'wide' ? 11 : 9
    const deep = gown === 'wide' ? 0.075 : gown === 'flared' ? 0.06 : 0.03
    const skirt: Ring[] = [[sway * 0.4, 0.015, -0.03, hem, hem * 1.05], [sway * 0.5, 0.16, -0.025, hem * 0.86, hem * 0.9], [sway * 0.8, 0.42, -0.005, knee, knee * 0.98], [sway, 0.68, 0, thigh, thigh * 0.84], ring(0.84, 0.18, 0.143, -0.01), ...torso]
    body.limb(cloth(skirt), coat, fine ? sides + 8 : sides + 1, fine ? { fold: (a, i) => 1 + (i < 5 ? deep * (1 - i / 5) * Math.sin(a * folds + i * 0.35) : 0), tone: (a, i) => 1 + (i < 5 ? 0.2 * (1 - i / 6) * Math.sin(a * folds + i * 0.35) : 0) } : {})
    if (train) body.limb([[0, 0.7, -0.08, 0.14, 0.08], [0, 0.3, -0.32, 0.26, 0.09], [0, 0.09, -0.75, 0.4, 0.05], [0, 0.03, -1.3, 0.52, 0.025], [0, 0.018, -1.85, 0.5, 0.014], [0, 0.012, -2.1, 0.34, 0.01]], coat, fine ? 18 : 8, { fold: (a) => 1 + 0.05 * Math.sin(a * 7), tone: (a) => 1 + 0.16 * Math.sin(a * 9) })
    body.limb([ring(1.29, 0.142, 0.085, -0.002), ring(1.37, 0.158, 0.074, -0.008), ring(1.42, 0.15, 0.06, -0.012), ring(1.455, 0.085, 0.052, -0.012), ring(1.5, 0.05, 0.048, -0.002), ring(1.57, 0.043, 0.045, 0.006)], skin, sides)
    if (fine && looks.cut % 2 === 0) for (const side of [-1, 1]) body.limb([[...front(1.31, side * 0.085, 0), 0.01, 0.01], [...along(spine(1.43), [side, 0, 0], 0.105), 0.011, 0.012], [...along(along(spine(1.33), [side, 0, 0], 0.1), [0, 0, 1], -0.09), 0.01, 0.01]], coat, 4) // straps
    if (fine > 1) body.limb([ring(1.452, 0.072, 0.058, 0), ring(1.462, 0.066, 0.055, 0)], '#e9e2cf', 12)
  } else {
    feet.forEach(([x, z, up = 0, heel = 0], i) => {
      const side = i ? -1 : 1
      const hip: Point = [side * 0.088 + sway, HIP - low, 0]
      const ankle: Point = [x, 0.085 + up + heel, z]
      const knee = joint(hip, ankle, 0.43, 0.43, [side * 0.12, 0, 1])
      body.limb(bends([[...along(hip, [0, 1, 0], 0.02), 0.086, 0.098], [...mix(hip, knee, 0.3), 0.088, 0.096], [...mix(hip, knee, 0.75), 0.075, 0.08], [...knee, 0.068, 0.073], [...mix(knee, ankle, 0.35), 0.064, 0.072], [...mix(knee, ankle, 0.8), 0.056, 0.062], [...along(ankle, [0, -1, 0], 0.02), 0.058, 0.068]] as Ring[], fine, fine ? [0, 1, 3, 4, 6] : [0, 3, 6]), legs, few)
      const sole = up + 0.035
      body.limb([[x, sole + heel, z - 0.085, 0.03, 0.024], [x, sole + heel * 0.8 + 0.014, z - 0.03, 0.041, 0.042], [x + side * 0.008, sole + heel * 0.3 + 0.006, z + 0.08, 0.044, 0.032], [x + side * 0.012, sole, z + 0.165, 0.032, 0.02]], '#0b0b0d', few)
    })
    body.limb(cloth(torso), coat, sides, fine ? { tone: (a, i) => 1 + 0.12 * Math.sin(a * 3 + i * 1.7) } : {})
    if (!cap && !fine) body.sheet([[front(1.08, 0, 0.012)], [front(1.38, -0.068, 0.012), front(1.38, 0.068, 0.012)]].map((row) => (row.length > 1 ? row : [row[0], row[0]])), shirt)
    else if (!cap) {
      const rows = [1.06, 1.1, 1.22, 1.33, 1.4, 1.445, 1.475, 1.5] // a row wherever the chest bends, or it comes through
      const open = (i: number) => [0.004, 0.02, 0.048, 0.064, 0.066, 0.06, 0.05, 0.042][i]
      body.sheet(rows.map((y, i) => [-1, 0, 1].map((n) => front(y, n * open(i), 0.006))), shirt)
      for (const side of [-1, 1]) body.sheet(rows.slice(0, 7).map((y, i) => [0, 1].map((n) => front(y, side * (open(i) + (side > 0 ? n : 1 - n) * [0.01, 0.018, 0.04, 0.054, 0.058, 0.045, 0.02][i]), 0.008))), new Color(coat).multiplyScalar(2.2).getStyle())
      if (plain) body.sheet([[front(1.1, -0.012, 0.01), front(1.1, 0.012, 0.01)], [front(1.44, -0.02, 0.01), front(1.44, 0.02, 0.01)], [front(1.49, -0.012, 0.01), front(1.49, 0.012, 0.01)]], '#3b2430')
      else for (const side of [-1, 1]) body.sheet([[front(1.468, 0, 0.022), front(1.452, side * 0.056, 0.014)], [front(1.482, 0, 0.022), front(1.496, side * 0.054, 0.014)]].map((row) => (side > 0 ? row : row.reverse())), '#0a0a0c')
      if (fine) body.sheet([[front(1.3, 0.1, 0.006), front(1.3, 0.14, 0.006)], [front(1.325, 0.1, 0.006), front(1.33, 0.14, 0.006)]], '#dedbd4')
      if (fine > 1) for (const y of [1.13, 1.22, 1.31]) body.sheet([[front(y, -0.005, 0.009), front(y, 0.005, 0.009)], [front(y + 0.01, -0.005, 0.009), front(y + 0.01, 0.005, 0.009)]], '#15151a')
    }
    body.limb([ring(1.47, 0.062, 0.062, -0.002), ring(1.535, 0.058, 0.06, 0.002)], shirt, sides)
    body.limb([ring(1.5, 0.051, 0.053, 0), ring(1.6, 0.049, 0.052, 0.008)], skin, sides)
  }

  // arms, whose elbows hang down and a little out
  const [narrow, thick] = gown ? [0.83, 0.68] : [1, 1]
  const [, neckY, neckZ] = spine(1.415)
  hands.forEach(([x, y, z], i) => {
    const side = i ? -1 : 1
    const [cx] = spine(1.415)
    const shoulder: Point = [cx + side * 0.19 * narrow, neckY, neckZ - 0.006]
    const raised = y > 1.3
    const wrist: Point = [x * (y < 1 ? narrow : 1) + sway * 0.5, y - low - (pose === 'kneel' ? 0.01 : 0), z + lean * (raised ? 1 : 0.5)]
    const elbow = joint(shoulder, wrist, 0.29, 0.26, raised ? [side * 0.9, pose === 'wave' ? -0.4 : -0.8, 0.25] : [side * 0.55, -0.3, -0.8])
    const sleeve = gown ? skin : cap ? shirt : coat
    const r = (at: Point, by: number): Ring => [...at, by * thick, by * thick]
    body.limb(bends([r([cx + side * 0.12 * narrow, neckY + 0.002, neckZ - 0.006], 0.04), r([cx + side * 0.165 * narrow, neckY - 0.004, neckZ - 0.006], 0.054), r(mix(shoulder, elbow, 0.12), 0.06), r(mix(shoulder, elbow, 0.35), 0.057), r(mix(shoulder, elbow, 0.75), 0.05), r(elbow, 0.046), r(mix(elbow, wrist, 0.35), 0.045), r(mix(elbow, wrist, 0.95), 0.034)], fine, fine ? [0, 2, 4, 5, 7] : [0, 2, 5, 7]), sleeve, few)
    if (!gown && fine) body.limb([r(mix(elbow, wrist, 0.9), 0.031), r(mix(elbow, wrist, 1.02), 0.03)], shirt, few)
    const way = unit(less(wrist, elbow))
    const holds = pose === 'camera' || pose === 'kneel' || pose === 'lean' || pose === 'high'
    hand(body, mix(elbow, wrist, 0.99), pose === 'wave' && !i ? unit([way[0] * 0.3, 1, 0.1]) : way, holds ? [-side * 0.6, 0.2, 1] : pose === 'wave' && !i ? [0, 0, 1] : pose === 'talk' && !i ? [0, 1, 0] : [-side, 0, 0.35], skin, fine, pose === 'wave' ? 0.08 : holds ? 0.8 : 0.4)
  })
  if (pose === 'clutch') body.box([0.0, 1.05 - low, 0.235], [0.17, 1.14 - low, 0.265], '#c9b27a')

  const chin = spine(1.545)
  const own = body.frame
  body.frame = own.clone().multiply(new Matrix4().makeTranslation(chin[0], chin[1], chin[2] + 0.012)).multiply(new Matrix4().makeRotationY(look)).multiply(new Matrix4().makeRotationX(nod))
  head(body, looks)
  body.frame = own
  if (pose === 'camera' || pose === 'high' || pose === 'kneel' || pose === 'lean') {
    const y = (pose === 'high' ? 1.98 : 1.665) - low - lean * lean
    const z = 0.14 + lean
    body.box([-0.07, y - 0.048, z], [0.07, y + 0.045, z + 0.07], '#17181b')
    if (fine) body.box([-0.028, y + 0.045, z + 0.005], [0.028, y + 0.074, z + 0.065], '#17181b')
    body.limb([[0, y - 0.004, z + 0.065, 0.04, 0.04], [0, y - 0.004, z + 0.2, 0.044, 0.044], [0, y - 0.004, z + 0.215, 0.05, 0.05]], '#24262b', few + 2)
    if (fine) {
      body.box([-0.038, y + 0.08, z], [0.038, y + 0.145, z + 0.075], '#1f2125')
      body.sheet([[[-0.033, y + 0.087, z + 0.078], [0.033, y + 0.087, z + 0.078]], [[-0.033, y + 0.138, z + 0.078], [0.033, y + 0.138, z + 0.078]]], '#dfe4ea')
    }
  }
}

const SKINS = ['#c99474', '#a06a49', '#6d4330', '#d9ab8d', '#b57f5d', '#4f3024']
const HAIRS = ['#1d1512', '#3b271a', '#100d0c', '#6a4424', '#8d8a86', '#a07a48']
const GOWNS = ['#17181f', '#0f4a44', '#c9c0ae', '#1d2f6b', '#b08d57', '#4d2f63', '#9fb3c4', '#c48f86', '#24453a', '#dad6cc']
export interface Somebody {
  at: readonly [u: number, v: number]
  /** How high they stand. */
  y: number
  turn: number
  who: 'press' | 'guest' | 'gown' | 'usher' | 'public'
  pose?: Pose
  /** What they look at, if not straight before them. */
  eyes?: readonly [u: number, v: number]
  /** Settles skin, hair and dress. */
  tone?: number
  /** Her gown lies on the ground behind her. */
  train?: boolean
}

/** How near somebody stands to any place to look from. */
const nearest = ([u, v]: readonly [number, number]) => Math.min(...Object.values(VIEWS).map(({ from }) => Math.hypot(from[0] - u, from[2] - v)))

/** Sets everybody down as one shape. */
export function crowd({ to, whole, detail }: Work, people: readonly Somebody[], random: Random = chance(64)) {
  const body = new Body()
  for (const { at: [u, v], y, turn, who, pose = 'rest', eyes, tone = Math.floor(random() * 360), train = false } of people) {
    const far = nearest([u, v])
    const fine: Fine = whole ? (far < 12.5 ? 2 : far < 21 ? 1 : 0) : far < 15 && detail.shadows ? 1 : 0
    const pick = <T>(list: readonly T[], by: number) => list[Math.floor(tone / by) % list.length]
    const turned = eyes ? Math.atan2(eyes[0] - u, eyes[1] - v) - turn : (random() - 0.5) * 0.7
    const look = Math.max(-1, Math.min(1, Math.atan2(Math.sin(turned), Math.cos(turned))))
    const looks: Looks = {
      skin: pick(SKINS, 1), hair: pick(HAIRS, 5), cut: Math.floor(tone / 3) % 5, pose, look, nod: eyes ? 0.05 : random() * 0.12 - 0.02, fine, train, coat: '#15161c',
      ...(who === 'gown' && { coat: pick(GOWNS, 2), gown: pick(['straight', 'flared', 'wide', 'straight', 'flared'] as const, 7) }),
      ...(who === 'usher' && { coat: '#e6e4de', shirt: '#e6e4de', legs: '#1b2233', cap: '#eceae4' }),
      ...(who === 'public' && { coat: pick(['#4c6a7d', '#8a7a62', '#3c4a3f', '#7a4a44', '#b9b2a4'], 2), legs: pick(['#2d3a55', '#57503f', '#23252b'], 3), plain: true }),
    }
    const tall = (who === 'gown' ? 0.945 : 0.975) + random() * 0.07
    body.frame = new Matrix4().makeTranslation(u, y, v).multiply(new Matrix4().makeRotationY(turn)).multiply(new Matrix4().makeScale(tall * (0.96 + random() * 0.09), tall, tall))
    somebody(body, looks)
  }
  if (people.length) to.add(body.shape(), { name: 'own people', frame: 'building', finish: 'guests', casts: true, receives: true, spare: 'detail' })
}

/** Where cameras may go off: a small light that faces whoever looks. */
export function flashes({ to }: Work, spots: readonly Point[]) {
  to.crowd(to.shape('flash', () => fromGeometry(new PlaneGeometry(2, 2), ['position'])), spots.map(([u, y, v]) => ({ at: [u, y, v] })), { name: 'own flashes', frame: 'building', finish: 'flashes' })
}

/** A post with a round foot, as ropes hang from. */
export const post = (sides: number): Shape => {
  const body = new Body()
  body.limb([[0, 0, 0, 0.15, 0.15], [0, 0.03, 0, 0.14, 0.14], [0, 0.05, 0, 0.03, 0.03], [0, 0.94, 0, 0.025, 0.025], [0, 0.96, 0, 0.045, 0.045], [0, 1, 0, 0.03, 0.03]], '#c9b27a', sides)
  return body.shape()
}
