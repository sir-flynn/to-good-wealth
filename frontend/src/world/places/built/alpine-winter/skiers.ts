import type { Point, Spot } from '../../kit/building/Faces'
import type { Kit } from '../../kit/building/Kit'
import type { Work } from '../kind'
import type { Top } from './grounds'
import { bearingOf, PAD, way } from './measures'

// Those who ski: two who come down the last of the slope with bent knees, one who has just arrived with the skis on a shoulder, one who buckles
// up, and the guide who shows them the way.

interface Look { coat: string; trousers: string; helmet: string; skis: string; pack?: string }
type Side = -1 | 1

/** Adds to a figure in its own axes: x to its left, y up, z ahead. */
type Put = (p: Point) => Point
const unit = (p: Point): Point => {
  const long = Math.hypot(...p) || 1
  return [p[0] / long, p[1] / long, p[2] / long]
}

/** A limb or a body: round about a line through points, each with its breadth and depth. */
function limb(k: Kit, put: Put, line: readonly (readonly [x: number, y: number, z: number, wide: number, deep?: number])[], colour: string | ((i: number) => string), finish = 'skin', sides = k.fine ? 9 : 6) {
  const rings = line.map(([x, y, z, wide, deep = wide], i) => {
    const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]]
    const on = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]])
    // across it, as near to the left and right of the figure as may be
    const p = unit(Math.abs(on[0]) > 0.9 ? [0, 0, 1] : [1 - on[0] * on[0], -on[0] * on[1], -on[0] * on[2]])
    const q: Point = [on[1] * p[2] - on[2] * p[1], on[2] * p[0] - on[0] * p[2], on[0] * p[1] - on[1] * p[0]]
    return Array.from({ length: sides }, (_, n) => {
      const t = n / sides * Math.PI * 2
      const [c, s] = [Math.cos(t), Math.sin(t)]
      const out = [0, 1, 2].map((e) => p[e] * c * wide + q[e] * s * deep) as unknown as Point
      const at = put([x + out[0], y + out[1], z + out[2]])
      const [o, f] = [put([0, 0, 0]), put(unit(out))]
      return { at, n: [f[0] - o[0], f[1] - o[1], f[2] - o[2]] as Point }
    })
  })
  const first = rings[0][0].at
  for (let i = 1; i < rings.length; i++) for (let n = 0; n < sides; n++) {
    const [a, b, c, d] = [rings[i - 1][n], rings[i - 1][(n + 1) % sides], rings[i][(n + 1) % sides], rings[i][n]]
    const tone = typeof colour === 'string' ? colour : colour(i - 1)
    k.quad(finish, a.at, b.at, c.at, d.at, tone, undefined, [a.n, b.n, c.n, d.n])
  }
  return first
}

/** One ski, or two laid on one another: long, narrow, and turned up at the tip. `from` is its tail, `to` its tip, `up` the way its top faces. */
function ski(k: Kit, put: Put, from: Point, to: Point, up: Point, colour: string, wide = 0.045) {
  const on = unit([to[0] - from[0], to[1] - from[1], to[2] - from[2]])
  const side: Point = unit([on[1] * up[2] - on[2] * up[1], on[2] * up[0] - on[0] * up[2], on[0] * up[1] - on[1] * up[0]])
  const long = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2])
  const at = (t: number, s: number, h: number): Point => {
    const bent = 0.16 * Math.max(0, (t - 0.86) / 0.14) ** 2 + h
    const narrow = wide * (t > 0.9 ? 1.2 - 8 * (t - 0.9) : 1.15 - 0.4 * Math.sin(Math.min(1, t / 0.9) * Math.PI))
    return put([0, 1, 2].map((e) => from[e] + on[e] * long * t + side[e] * s * narrow + up[e] * bent) as unknown as Point)
  }
  const steps = k.fine ? [0, 0.3, 0.6, 0.86, 0.94, 1] : [0, 0.86, 1]
  for (let i = 1; i < steps.length; i++) {
    const [a, b] = [steps[i - 1], steps[i]]
    k.quad('gloss', at(a, 1, 0.012), at(b, 1, 0.012), at(b, -1, 0.012), at(a, -1, 0.012), colour)
    k.quad('gloss', at(a, -1, -0.006), at(b, -1, -0.006), at(b, 1, -0.006), at(a, 1, -0.006), '#1d1f24')
    for (const s of [-1, 1]) k.quad('gloss', ...((s > 0 ? [at(a, s, -0.006), at(b, s, -0.006), at(b, s, 0.012), at(a, s, 0.012)] : [at(b, s, -0.006), at(a, s, -0.006), at(a, s, 0.012), at(b, s, 0.012)]) as [Point, Point, Point, Point]), '#2a2c31')
  }
}

const pole = (k: Kit, put: Put, hand: Point, tip: Point) => {
  const on = unit([tip[0] - hand[0], tip[1] - hand[1], tip[2] - hand[2]])
  const back = (p: Point, by: number): Point => [p[0] - on[0] * by, p[1] - on[1] * by, p[2] - on[2] * by]
  limb(k, put, [[...back(hand, 0.09), 0.018], [...back(hand, -0.07), 0.016], [...back(hand, -0.08), 0.009], [...tip, 0.006]], '#34373d', 'gloss', 5)
  limb(k, put, [[...back(tip, 0.09), 0.05], [...back(tip, 0.075), 0.012]], '#22242a', 'gloss', 7)
}

/** How a figure holds itself: hips, chest and head, then for each side the knee, ankle, elbow and hand. */
interface Pose { hips: Point; chest: Point; head: Point; knees: [Point, Point]; ankles: [Point, Point]; elbows: [Point, Point]; hands: [Point, Point] }

function person(k: Kit, put: Put, pose: Pose, { coat, trousers, helmet, pack }: Look) {
  const { hips, chest, head, knees, ankles, elbows, hands } = pose
  const mid = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
  const dark = '#1f2126'
  for (const n of [0, 1] as const) {
    const side = (n ? 1 : -1) as Side
    const [knee, ankle, elbow, hand] = [knees[n], ankles[n], elbows[n], hands[n]]
    const hip: Point = [hips[0] + side * 0.095, hips[1] - 0.02, hips[2]]
    limb(k, put, [[...hip, 0.105, 0.115], [...mid(hip, knee, 0.5), 0.092, 0.098], [...knee, 0.076, 0.082], [...mid(knee, ankle, 0.45), 0.078, 0.08], [...mid(knee, ankle, 0.82), 0.082, 0.088]], trousers)
    // a boot with its cuff, leaning forward over its sole
    limb(k, put, [[...mid(knee, ankle, 0.72), 0.072, 0.08], [...ankle, 0.07, 0.085], [ankle[0], ankle[1] - 0.06, ankle[2] + 0.02, 0.062, 0.14], [ankle[0], ankle[1] - 0.1, ankle[2] + 0.03, 0.055, 0.15], [ankle[0], ankle[1] - 0.101, ankle[2] + 0.03, 0.001, 0.001]], dark)
    const shoulder: Point = [chest[0] + side * 0.185, chest[1] + 0.1, chest[2]]
    limb(k, put, [[chest[0] + side * 0.1, chest[1] + 0.13, chest[2], 0.07], [...shoulder, 0.078], [...mid(shoulder, elbow, 0.55), 0.068], [...elbow, 0.06], [...mid(elbow, hand, 0.6), 0.056], [...mid(elbow, hand, 0.84), 0.05]], coat)
    const on = unit([hand[0] - elbow[0], hand[1] - elbow[1], hand[2] - elbow[2]])
    limb(k, put, [[...mid(elbow, hand, 0.78), 0.054], [...hand, 0.052], [hand[0] + on[0] * 0.07, hand[1] + on[1] * 0.07, hand[2] + on[2] * 0.07, 0.03], [hand[0] + on[0] * 0.08, hand[1] + on[1] * 0.08, hand[2] + on[2] * 0.08, 0.001]], '#2b2622')
  }
  // a jacket that is a little full, with a collar, and a hood that hangs behind it
  const waist = mid(hips, chest, 0.42)
  const neck = mid(chest, head, 0.56)
  limb(k, put, [[hips[0], hips[1] - 0.13, hips[2], 0.185, 0.145], [hips[0], hips[1] - 0.02, hips[2], 0.19, 0.15], [...waist, 0.172, 0.14], [...mid(waist, chest, 0.6), 0.198, 0.15], [chest[0], chest[1] + 0.06, chest[2], 0.198, 0.14], [chest[0], chest[1] + 0.155, chest[2] + 0.005, 0.12, 0.1], [...neck, 0.075, 0.08], [neck[0], neck[1] + 0.05, neck[2] + 0.01, 0.07, 0.076]], coat)
  limb(k, put, [[chest[0], chest[1] + 0.02, chest[2] - 0.15, 0.03, 0.02], [chest[0], chest[1] + 0.09, chest[2] - 0.155, 0.1, 0.045], [chest[0], chest[1] + 0.17, chest[2] - 0.1, 0.105, 0.05]], coat)
  if (pack) limb(k, put, [[waist[0], waist[1] - 0.02, waist[2] - 0.19, 0.1, 0.05], [waist[0], waist[1] + 0.03, waist[2] - 0.215, 0.145, 0.085], [chest[0], chest[1], chest[2] - 0.215, 0.14, 0.085], [chest[0], chest[1] + 0.1, chest[2] - 0.18, 0.09, 0.05], [chest[0], chest[1] + 0.11, chest[2] - 0.17, 0.001, 0.001]], pack)
  const [x, y, z] = head
  limb(k, put, [[x, y - 0.12, z + 0.02, 0.04, 0.045], [x, y - 0.085, z + 0.022, 0.062, 0.078], [x, y - 0.02, z + 0.016, 0.073, 0.088], [x, y + 0.03, z + 0.01, 0.075, 0.09]], '#c9967a')
  limb(k, put, [[x, y - 0.06, z - 0.03, 0.088, 0.075], [x, y + 0.012, z - 0.012, 0.105, 0.112], [x, y + 0.07, z, 0.108, 0.125], [x, y + 0.13, z, 0.085, 0.1], [x, y + 0.165, z, 0.04, 0.05], [x, y + 0.172, z, 0.001, 0.001]], helmet, 'skin', k.fine ? 12 : 7)
  limb(k, put, [[x - 0.085, y + 0.022, z + 0.07, 0.03, 0.018], [x - 0.04, y + 0.024, z + 0.102, 0.036, 0.022], [x + 0.04, y + 0.024, z + 0.102, 0.036, 0.022], [x + 0.085, y + 0.022, z + 0.07, 0.03, 0.018]], '#3a3026', 'gloss', 6) // goggles
}

const LOOKS: readonly Look[] = [
  { coat: '#5c2a33', trousers: '#2a2c33', helmet: '#c9cbd0', skis: '#6b6f78' },
  { coat: '#37485c', trousers: '#4a4d55', helmet: '#26292f', skis: '#7d6a4b' },
  { coat: '#3d4a3c', trousers: '#2c2a28', helmet: '#8b8577', skis: '#3b4a5c', pack: '#6a4630' },
  { coat: '#6b5a40', trousers: '#26282e', helmet: '#2b2d33', skis: '#54595f' },
  { coat: '#3f4452', trousers: '#57504a', helmet: '#b9bcc2', skis: '#633a36' },
]

const SKI_LENGTH = 1.72
/** Skis under both boots, side by side. */
const onSkis = (k: Kit, put: Put, ankles: readonly Point[], colour: string) => ankles.forEach(([x, , z]) => ski(k, put, [x, 0.03, z - SKI_LENGTH * 0.46], [x, 0.03, z + SKI_LENGTH * 0.54], [0, 1, 0], colour))

/** Coming down: low over bent knees, hands ahead, poles trailing. `lean` is how far into the turn. */
function gliding(k: Kit, put: Put, look: Look, lean: number) {
  const over = ([x, y, z]: Point): Point => [x + lean * y, y, z]
  const pose: Pose = {
    hips: over([0, 0.76, -0.2]), chest: over([-lean * 0.1, 1.14, 0.06]), head: over([-lean * 0.2, 1.43, 0.17]),
    knees: [over([-0.13, 0.47, 0.17]), over([0.13, 0.47, 0.22])], ankles: [[-0.13, 0.17, -0.02], [0.13, 0.17, 0.06]],
    elbows: [over([-0.37, 1, 0.1]), over([0.37, 1, 0.14])], hands: [over([-0.34, 0.93, 0.42]), over([0.35, 0.98, 0.46])],
  }
  person(k, put, pose, look)
  onSkis(k, put, pose.ankles, look.skis)
  pole(k, put, pose.hands[0], over([-0.5, 0.3, -0.5]))
  pole(k, put, pose.hands[1], over([0.52, 0.34, -0.45]))
}

/** Standing with both skis on a shoulder, one hand over them and the poles in the other as a stick. */
function carrying(k: Kit, put: Put, look: Look) {
  const pose: Pose = {
    hips: [0, 0.94, -0.03], chest: [0, 1.33, 0], head: [-0.04, 1.63, 0.03], knees: [[-0.11, 0.52, 0.09], [0.12, 0.53, 0.02]], ankles: [[-0.12, 0.11, 0.06], [0.14, 0.11, -0.1]],
    elbows: [[-0.33, 1.13, 0.04], [0.3, 1.17, 0.22]], hands: [[-0.36, 1.06, 0.3], [0.21, 1.37, 0.48]],
  }
  person(k, put, pose, look)
  for (const d of [0, 0.03]) ski(k, put, [0.19, 1.86 + d, -0.92], [0.23, 1.28 + d, 0.72], unit([0, 0.94, 0.33]), d ? look.skis : '#2b2e35')
  for (const d of [0, 0.05]) pole(k, put, [-0.36 - d, 1.08, 0.31], [-0.42 - d, 0.02, 0.4])
}

/** Bent over a boot with one knee well forward, the skis laid ready. */
function buckling(k: Kit, put: Put, look: Look) {
  const pose: Pose = {
    hips: [0, 0.72, -0.26], chest: [0, 0.96, 0.08], head: [0, 1.16, 0.3], knees: [[-0.13, 0.5, 0.2], [0.14, 0.42, 0.02]], ankles: [[-0.13, 0.17, 0.1], [0.14, 0.17, -0.3]],
    elbows: [[-0.33, 0.72, 0.2], [0.3, 0.7, 0.24]], hands: [[-0.19, 0.42, 0.28], [-0.03, 0.44, 0.3]],
  }
  person(k, put, pose, look)
  onSkis(k, put, [pose.ankles[0], [0.3, 0, 0.1]], look.skis)
  for (const x of [0.62, 0.72]) pole(k, put, [x, 1.12, 0.3], [x + 0.03, -0.1, 0.34])
}

/** The guide, on skis, one pole planted and the other lifted towards the slope. */
function showing(k: Kit, put: Put, look: Look) {
  const pose: Pose = {
    hips: [0, 0.91, -0.1], chest: [0.02, 1.3, -0.02], head: [0.05, 1.6, 0.02], knees: [[-0.12, 0.54, 0.1], [0.12, 0.54, 0.1]], ankles: [[-0.12, 0.17, -0.02], [0.12, 0.17, 0]],
    elbows: [[-0.34, 1.13, 0.06], [0.45, 1.3, 0.14]], hands: [[-0.35, 1.08, 0.33], [0.68, 1.47, 0.34]],
  }
  person(k, put, pose, look)
  onSkis(k, put, pose.ankles, look.skis)
  pole(k, put, pose.hands[0], [-0.42, -0.02, 0.42])
  pole(k, put, pose.hands[1], [1.48, 1.94, 0.95])
}

/** `lines` are the two fresh tracks that end here: the first two skiers are still on them. */
export function skiers({ k, detail }: Work, top: Top, lines: readonly (readonly Spot[])[]) {
  if (!detail.shadows) return
  k.group = 'people skiers'
  /** Sets a figure down with its face to a true direction. */
  const stand = (spot: Spot, bearing: number): Put => {
    const [u, v] = spot
    const y = top(u, v)
    const [p, q] = way(bearing, 1)
    return ([a, b, c]) => [u - q * a + p * c, y + b, v + p * a + q * c]
  }
  carrying(k, stand(way(300, 6.6, PAD), 142), LOOKS[0])
  buckling(k, stand(way(317, 7.4, PAD), 205), LOOKS[1])
  showing(k, stand(way(304, 9.3, PAD), 110), LOOKS[2])
  lines.slice(0, 2).forEach((line, i) => {
    const at = Math.max(2, line.length - 1 - Math.round(line.length * [0.1, 0.17][i]))
    const [[a, b], [c, d]] = [line[at - 1], line[at + 1]]
    gliding(k, stand(line[at], bearingOf(c - a, d - b)), LOOKS[3 + i], i ? 0.2 : -0.16)
  })
}
