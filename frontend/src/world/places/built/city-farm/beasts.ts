import { Color, Matrix4, Vector3 } from 'three'
import { chance, type Random } from '../../kit/random'
import { type Clay, mixed, type Station, stand, type Three, tone } from './Clay'

const [HORN, HOOF, EYE] = ['#7d6a58', '#2a2422', '#15100e']
const RAD = Math.PI / 180

export interface Goat {
  front: string
  back: string
  /** How high the forequarters are lifted, in degrees, and where its forefeet then stand. */
  rears?: { lift: number; feet: Three }
  /** Where its head is, from the withers, and how it is turned: to its left, and down. In degrees. */
  head?: Three
  look?: number
  nod?: number
  /** One without horns and beard, with long legs for its size. */
  kid?: boolean
  /** A register in its mouth, or a wisp of hay. */
  book?: boolean
  chews?: boolean
  locks?: number
  /** A donkey: thick neck, long ears that stand up, no horns. */
  donkey?: boolean
  legs?: string
}

/** A goat about 0.75 at the withers that stands on nought and looks along +z. Long hair hangs from its flanks. */
export function goat(clay: Clay, { front, back, rears, head = [0, 0.3, 0.3], look = 0, nod = 12, kid = false, book = false, chews = false, locks = 0, donkey = false, legs: shanks }: Goat, random: Random = chance(5)) {
  const lift = (rears?.lift ?? 0) * RAD
  const [HIP_Y, HIP_Z] = [0.55, -0.27]
  const body = new Matrix4().makeTranslation(0, HIP_Y, HIP_Z).multiply(new Matrix4().makeRotationX(-lift)).multiply(new Matrix4().makeTranslation(0, -HIP_Y, -HIP_Z))
  /** Dark to the shoulder and pale behind, with a ragged edge, and paler under the belly. */
  const fur: Fur = (at) => {
    const t = 0.5 + (at.z - 0.1 + 0.035 * Math.sin(at.y * 41) + 0.02 * Math.sin(at.y * 97 + at.x * 31)) * 22
    const colour = mixed(back, front, t)
    return front === back || t > 0.5 ? colour.multiplyScalar(0.94 + 0.1 * Math.sin(at.z * 23 + at.y * 17)) : colour.multiplyScalar(0.9 + 0.13 * Math.min(1, at.y / 0.7))
  }
  const leg = (s: number, hind: boolean) => {
    const colour = shanks ?? (hind ? back : front)
    const sock = (_: number, __: number, at: Vector3) => mixed(HOOF, colour, 0.45 + at.y * 4)
    const long = kid ? 1.06 : 1
    if (hind) { // a thigh, a hock that points back, and a shank as thin as a stick
      clay.tube('coat', [[0.07 * s, 0.61, -0.25, 0.085, 0.12], [0.1 * s, 0.47 * long, -0.235, 0.062, 0.092], [0.103 * s, 0.37, -0.285, 0.037, 0.05], [0.102 * s, 0.305, -0.34, 0.031, 0.038], [0.1 * s, 0.25, -0.352, 0.0245], [0.1 * s, 0.14, -0.335, 0.0205], [0.1 * s, 0.08, -0.33, 0.027], [0.1 * s, 0.035, -0.316, 0.022]], sock, 9, 17, [0, 0, 1])
      hoof([0.1 * s, 0, -0.31])
      return
    }
    const shoulder = new Vector3(0.085 * s, 0.57, 0.2).applyMatrix4(body)
    const [fx, fy, fz] = rears ? rears.feet : [0.088, 0, 0.215]
    const foot = new Vector3(fx * s, fy, fz)
    /** So far down the leg, and so far forward of a straight one. */
    const on = (t: number, ahead: number, r: number, deep?: number): Station => [shoulder.x + (foot.x - shoulder.x) * t + 0.004 * s, shoulder.y + (foot.y - shoulder.y) * t, shoulder.z + (foot.z - shoulder.z) * t + ahead * (rears ? 3.2 : 1), r, deep]
    clay.tube('coat', [on(0, 0, 0.066, 0.092), on(0.26, -0.006, 0.047, 0.056), on(0.44, 0.008, 0.029), on(0.53, 0.014, 0.0335), on(0.61, 0.006, 0.0245), on(0.77, 0, 0.0195), on(0.87, 0.004, 0.0265), on(0.94, 0.01, 0.022)], sock, 9, 17, [0, 0, 1])
    hoof([foot.x, foot.y, foot.z + 0.01])
  }
  const hoof = ([x, y, z]: Three) => {
    if (clay.fine < 0.5) return clay.ball('plain', [x, y + 0.02, z + 0.004], [0.028, 0.024, 0.034], HOOF, 4)
    for (const side of [-1, 1]) clay.tube('plain', [[x + side * 0.014, y + 0.045, z - 0.01, 0.014, 0.018], [x + side * 0.0155, y + 0.02, z + 0.002, 0.0165, 0.026], [x + side * 0.016, y + 0.004, z + 0.01, 0.0175, 0.033]], HOOF, 6, 2, [0, 0, 1])
  }
  for (const s of [-1, 1]) for (const hind of [true, false]) leg(s, hind)
  clay.within(body, () => {
    // a deep belly that hangs lowest before the hind legs, hollow flanks, hips that stand out, a flat back
    const trunk: Station[] = donkey || kid
      ? [[0, 0.63, -0.41, 0.07, 0.075], [0, 0.6, -0.31, 0.125, 0.135], [0, 0.585, -0.12, 0.15, 0.16], [0, 0.575, 0.06, 0.152, 0.17], [0, 0.6, 0.22, 0.122, 0.165], [0, 0.64, 0.33, 0.08, 0.12]]
      : [[0, 0.655, -0.425, 0.055, 0.06], [0, 0.63, -0.35, 0.108, 0.115], [0, 0.6, -0.24, 0.124, 0.148], [0, 0.553, -0.1, 0.16, 0.19], [0, 0.55, 0.05, 0.162, 0.19], [0, 0.59, 0.19, 0.128, 0.172], [0, 0.63, 0.3, 0.088, 0.135], [0, 0.65, 0.36, 0.05, 0.08]]
    const skin = clay.tube('coat', trunk, (_, __, at) => fur(at), 14, 16, [0, 1, 0], undefined, true)
    const [hx, hy, hz] = [head[0], 0.7 + head[1], 0.28 + head[2]]
    const thick = donkey ? 1.35 : 1
    const neck = clay.tube('coat', [[0, 0.64, 0.18, 0.09, 0.14], [hx * 0.3, 0.69 + head[1] * 0.35, 0.3 + head[2] * 0.3, 0.064 * thick, 0.1 * thick], [hx * 0.75, 0.7 + head[1] * 0.8, 0.28 + head[2] * 0.7, 0.046 * thick, 0.066 * thick], [hx, hy, hz, 0.044, 0.05]], (_, __, at) => fur(at.clone().setZ(Math.max(at.z, 0.3))), 10, 10)
    for (let i = 0; i < locks; i++) lock(clay, skin, [0.07 + random() * 0.86, 0.07 + random() ** 1.3 * 0.36], 0.1 + random() * 0.1, random, fur)
    for (let i = 0; i < locks / 5; i++) lock(clay, neck, [0.1 + random() * 0.7, random() * 0.11], 0.07 + random() * 0.07, random, (at) => fur(at.clone().setZ(0.4)))
    if (locks > 60) for (const s of [-1, 1]) for (let i = 0; i < locks / 12; i++) { // breeches
      const thigh = (t: number, p: number, more = 0) => new Vector3((0.1 + 0.055 * Math.cos(p * 6) + more) * s, 0.6 - t * 0.22, -0.25 - 0.08 * Math.sin(p * 6) - t * 0.04 - more)
      lock(clay, thigh, [random(), random() * 0.45], 0.08 + random() * 0.05, random, fur, true)
    }
    if (donkey) {
      for (let i = 0; i < 9; i++) clay.ball('coat', [hx * i / 9, 0.78 + (hy - 0.72) * i / 9, 0.27 + (hz - 0.27) * i / 9 - 0.035], [0.02, 0.05, 0.04], '#3a302a', 5)
      clay.tube('coat', [[0, 0.68, -0.42, 0.025], [0, 0.55, -0.47, 0.016], [0, 0.36, -0.46, 0.014], [0, 0.26, -0.46, 0.03], [0, 0.18, -0.46, 0.012]], '#4a3e36', 5, 7, [0, 0, 1])
      clay.tube('coat', [[0, 0.755, -0.3, 0.018, 0.006], [0, 0.752, 0.1, 0.018, 0.006]], '#4a3e36', 4, 4)
    } else clay.tube('coat', [[0, 0.69, -0.42, 0.028, 0.016], [0, 0.755, -0.47, 0.034, 0.014], [0, 0.82, -0.475, 0.026, 0.01], [0, 0.86, -0.46, 0.006, 0.005]], back, 6, 7, [0, 0, 1])
    clay.within(new Matrix4().makeTranslation(hx, hy, hz).multiply(new Matrix4().makeRotationY(look * RAD)).multiply(new Matrix4().makeRotationX(nod * RAD)).scale(new Vector3(1, 1, 1).multiplyScalar(kid ? 1.12 : donkey ? 1.18 : 1)), () => face(clay, { front, kid, donkey, book, chews }, random))
  })
}

type Fur = (at: Vector3) => Color
/** A lock of hair that lies on the hide, runs down it, and hangs free below. It is lit as the hide is, or it would look like torn paper. */
function lock(clay: Clay, hide: (t: number, p: number, lift?: number) => Vector3, [t, half]: readonly [number, number], long: number, random: Random, fur: Fur, free = false) {
  const side = random() < 0.5 ? -1 : 1
  const wide = 0.008 + random() * 0.009
  const lean = (random() - 0.62) * 0.3
  const shade = 0.9 + random() * 0.17
  const spots: { at: Vector3; light: Vector3 }[] = []
  let p = half
  for (let i = 0; i < 4; i++) {
    const about = free ? p : 0.5 + side * (0.5 - p)
    const on = hide(t, about, 0.006 + 0.003 * i)
    const light = hide(t, about, 0.1).sub(hide(t, about)).normalize()
    const before = spots[i - 1]
    if (before) { // where the hide turns under, hair goes on straight down
      const step = long / 3
      const down = before.at.clone().add(new Vector3(0, -step, lean * step))
      if (!free && p > 0.1) on.setZ(before.at.z + lean * step)
      spots.push(free || p <= 0.1 ? { at: down.addScaledVector(before.light.clone().setY(0), 0.004), light: before.light } : { at: on, light })
    } else spots.push({ at: on, light })
    p = Math.max(0.02, p - long / 3 / 1.05)
  }
  const colour = fur(spots[0].at).clone().multiplyScalar(shade)
  const points: Parameters<Clay['put']>[1][number][] = []
  spots.forEach(({ at, light }, i) => {
    const w = wide * [0.55, 1, 0.8, 0][i]
    for (const s of i < 3 ? [-1, 1] : [0]) points.push({ at: at.clone().add(new Vector3(0, 0, s * w)), light, colour, s: t + s * w, t: i * long / 3 })
  })
  // its front is the side that the hide looks to
  const out = new Vector3().subVectors(points[1].at, points[0].at).cross(new Vector3().subVectors(points[2].at, points[0].at)).dot(points[0].light) > 0
  const index = [0, 1, 2, 2, 1, 3, 2, 3, 4, 4, 3, 5, 4, 5, 6]
  clay.put('coat', points, out ? index : index.reverse())
}

/** A head with its brow at nought, its nose along +z. */
function face(clay: Clay, { front, kid, donkey, book, chews }: { front: string; kid: boolean; donkey: boolean; book: boolean; chews: boolean }, random: Random) {
  const long = kid ? 0.19 : 0.25
  const muzzle = donkey ? '#cfc4b4' : mixed(front, '#8a7a70', 0.25).getStyle()
  const blaze = mixed(front, '#d8c8b0', 0.28)
  // a broad brow, a straight nose that narrows, soft lips
  clay.tube('coat', [[0, 0.002, -0.06, 0.044, 0.05], [0, 0.008, 0.005, 0.057, 0.064], [0, 0.002, long * 0.26, 0.05, 0.057], [0, -0.008, long * 0.52, 0.036, 0.046], [0, -0.016, long * 0.8, 0.031, 0.036], [0, -0.02, long * 0.95, 0.03, 0.03], [0, -0.022, long, 0.02, 0.02]], (t, p, at) => (t > 0.78 ? tone(muzzle) : tone(front).clone().lerp(blaze, Math.max(0, 1 - Math.abs(Math.abs(at.x) - 0.02) * 70) * (p > 0.3 && p < 0.7 ? 1 : 0))), 12, 14)
  clay.ball('plain', [0, -0.008, long + 0.006], [0.02, 0.0125, 0.009], '#3a2c2a', 8)
  clay.tube('coat', [[0, -0.04, long * 0.16, 0.03, 0.024], [0, -0.048, long * 0.55, 0.02, 0.017], [0, -0.05, long * 0.9, 0.019, 0.011]], muzzle, 8, 5)
  for (const s of [-1, 1]) {
    clay.ball('plain', [0.011 * s, -0.006, long + 0.013], [0.005, 0.0045, 0.004], '#120c0b', 5)
    if (donkey) {
      clay.ball('plain', [0.05 * s, 0.024, long * 0.24], [0.01, 0.013, 0.015], EYE, 6)
      clay.tube('coat', [[0.03 * s, 0.05, -0.02, 0.022, 0.014], [0.05 * s, 0.14, -0.035, 0.03, 0.013], [0.06 * s, 0.24, -0.03, 0.008, 0.006]], front, 6, 7, [0, 0, 1])
      continue
    }
    // amber, with a slot that lies level, under a heavy lid
    clay.ball('shiny', [0.0485 * s, 0.02, long * 0.2], [0.0105, 0.0135, 0.0165], '#a8783a', 9)
    clay.ball('plain', [0.0565 * s, 0.02, long * 0.2], [0.0035, 0.0036, 0.0112], EYE, 7)
    clay.tube('coat', [[0.047 * s, 0.026, long * 0.2 - 0.022, 0.006], [0.055 * s, 0.035, long * 0.2, 0.0085], [0.046 * s, 0.026, long * 0.2 + 0.022, 0.006]], mixed(front, '#000000', 0.25).getStyle(), 5, 5)
    clay.tube('coat', [[0.044 * s, 0.022, -0.022, 0.014, 0.013], [0.085 * s, 0.016, -0.014, 0.027, 0.01], [0.13 * s, -0.008, 0.004, 0.024, 0.007], [0.17 * s, -0.04, 0.02, 0.005, 0.003]], (t, p) => (p > 0.3 && p < 0.7 ? tone(front) : mixed(front, '#c98f7c', 0.45 * (1 - t))), 8, 9)
    if (kid) continue
    clay.tube('plain', [[0.022 * s, 0.045, 0, 0.0185, 0.022], [0.032 * s, 0.12, -0.02, 0.0165, 0.02], [0.05 * s, 0.19, -0.075, 0.0135, 0.0165], [0.078 * s, 0.222, -0.155, 0.01, 0.0125], [0.105 * s, 0.205, -0.235, 0.006, 0.0075], [0.12 * s, 0.172, -0.285, 0.002]], HORN, 8, 20, [0, 1, 0], (t) => 1 + 0.07 * Math.sin(t * 70) * (1 - t))
  }
  if (!kid && !donkey) for (let i = 0; i < (clay.fine < 0.5 ? 3 : 9); i++) { // a beard of many strands
    const [x, z, hang] = [(random() - 0.5) * 0.03, long * (0.5 + random() * 0.22), 0.11 + random() * 0.07]
    clay.tube('coat', [[x, -0.055, z, 0.007, 0.006], [x * 1.3, -0.06 - hang * 0.5, z - 0.008, 0.0065, 0.005], [x * 0.9, -0.06 - hang, z - 0.03, 0.001]], mixed(front, '#000000', random() * 0.25).getStyle(), 4, 3, [0, 0, 1])
  }
  if (chews) for (let i = 0; i < 6; i++) { // a wisp of hay, out of both corners of its mouth
    const s = i % 2 ? 1 : -1
    clay.tube('straw', [[0.012 * s, -0.032, long * 0.86, 0.002], [(0.05 + i * 0.008) * s, -0.04 - i * 0.004, long * 0.95, 0.002], [(0.08 + i * 0.012) * s, -0.075 - i * 0.008, long * (0.96 + i * 0.03), 0.001]], i % 3 ? '#b9a860' : '#8f9a4c', 3, 3)
  }
  if (!book) return
  // the register: flat, blue, one corner of it gone, and its pages hanging open
  clay.within(stand([0.03, -0.035, long - 0.005], 1.15, 0.84, 0.1, -0.5), () => {
    clay.box('plain', [-0.02, -0.28, -0.012], [0.21, -0.002, 0.012], '#f1ead8')
    clay.plate('plain', [[-0.03, -0.295], [0.22, -0.295], [0.22, -0.02], [0.15, 0.01], [-0.03, 0.01]], [0.012, 0.018], '#2f5f9e')
    clay.plate('plain', [[-0.03, -0.295], [0.22, -0.295], [0.22, 0.01], [-0.03, 0.01]], [-0.02, -0.014], '#2f5f9e')
    clay.box('plain', [0.04, -0.13, 0.018], [0.16, -0.06, 0.021], '#f5efe0')
  })
}

/** A sheep: a cloud of wool on four thin legs, grazing or looking up. */
export function sheep(clay: Clay, grazing: boolean) {
  const [WOOL, FACE] = ['#d9d0bd', '#3b322d']
  const bumpy = (x: number, y: number, z: number) => 1 + 0.045 * Math.sin(x * 31 + z * 23) * Math.cos(y * 29 + z * 17)
  clay.skin('wool', 14, 10, (p, q, out) => {
    const [a, b] = [p * 6.28318, q * 3.14159]
    const [x, y, z] = [-Math.sin(a) * Math.sin(b), -Math.cos(b), -Math.cos(a) * Math.sin(b)]
    const r = bumpy(x, y, z)
    return out.set(x * 0.25 * r, 0.6 + y * 0.25 * r, z * 0.45 * r)
  }, WOOL, [2, 1.3], true)
  const [y, z] = grazing ? [0.2, 0.62] : [0.8, 0.53]
  clay.tube('wool', [[0, 0.64, 0.28, 0.14, 0.15], [0, (0.64 + y) / 2 + 0.05, (0.3 + z) / 2 + 0.03, 0.105, 0.11], [0, y, z - 0.04, 0.07, 0.075]], WOOL, 9, 6)
  clay.within(stand([0, y, z], 0, 1, grazing ? 0.95 : 0.25), () => {
    clay.tube('coat', [[0, 0.02, -0.04, 0.05, 0.055], [0, 0.01, 0.05, 0.052, 0.055], [0, -0.01, 0.16, 0.034, 0.035], [0, -0.01, 0.19, 0.024, 0.022]], FACE, 8, 7)
    for (const s of [-1, 1]) clay.tube('coat', [[0.04 * s, 0.03, 0, 0.014], [0.09 * s, 0.025, 0, 0.024, 0.009], [0.13 * s, 0.01, 0, 0.005]], FACE, 5, 4)
    clay.ball('wool', [0, 0.06, -0.01], [0.06, 0.04, 0.055], WOOL, 7)
  })
  for (const s of [-1, 1]) for (const at of [-0.25, 0.24]) clay.tube('coat', [[0.11 * s, 0.45, at, 0.045], [0.11 * s, 0.22, at, 0.026], [0.11 * s, 0, at, 0.027]], FACE, 6, 4, [0, 0, 1])
}

/** A hen, or a duck that sits on the water. */
export function bird(clay: Clay, { body, tail = body, head = body, pecks = false, duck = false, tall = 1 }: { body: string; tail?: string; head?: string; pecks?: boolean; duck?: boolean; tall?: number }) {
  const [RED, BEAK] = ['#b32d25', duck ? '#c98f2e' : '#c9963c']
  const down = duck ? -0.16 : 0
  clay.within(stand([0, down, 0], 0, tall, pecks ? 0.5 : 0), () => {
    clay.tube('coat', [[0, 0.3, -0.19, 0.018, 0.05], [0, 0.235, -0.1, 0.07, 0.075], [0, 0.215, 0.02, 0.088, 0.088], [0, 0.24, 0.12, 0.05, 0.065]], (along) => mixed(tail, body, along * 3), 10, 9)
    for (const s of [-1, 1]) clay.ball('coat', [0.075 * s, 0.235, -0.03], [0.022, 0.055, 0.1], mixed(body, tail, 0.35).getStyle(), 8)
    if (!duck) for (const [x, y, z] of [[0, 0.41, -0.24], [0.02, 0.39, -0.27], [-0.02, 0.36, -0.28]] as const) clay.tube('coat', [[0, 0.25, -0.14, 0.03, 0.03], [x, y, z, 0.012, 0.034]], tail, 5, 2)
    const neck = duck ? 0.37 : 0.36
    clay.tube('coat', [[0, 0.235, 0.1, 0.052, 0.055], [0, 0.31, 0.125, 0.034], [0, neck, 0.135, 0.028]], (along) => mixed(body, head, along * 1.6), 7, 5, [0, 0, 1])
    clay.ball('coat', [0, neck + 0.02, 0.145], [0.03, 0.032, 0.036], head, 8)
    clay.tube('plain', [[0, neck + 0.014, 0.17, duck ? 0.017 : 0.011, 0.009], [0, neck + 0.008, duck ? 0.225 : 0.205, duck ? 0.016 : 0.003, 0.004]], BEAK, 5, 2)
    for (const s of [-1, 1]) clay.ball('plain', [0.026 * s, neck + 0.028, 0.156], [0.004, 0.005, 0.005], EYE, 5)
    if (duck) return
    for (const [y, z] of [[0.056, 0.13], [0.064, 0.15], [0.052, 0.168]]) clay.ball('plain', [0, neck + y, z], [0.006, 0.016, 0.011], RED, 5)
    clay.ball('plain', [0, neck - 0.012, 0.168], [0.008, 0.018, 0.009], RED, 5)
  })
  if (!duck) for (const s of [-1, 1]) {
    clay.bar('plain', [0.035 * s, 0.17 * tall, 0], [0.038 * s, 0, 0.005], 0.008, BEAK, 4)
    clay.bar('plain', [0.038 * s, 0.006, -0.02], [0.038 * s, 0.006, 0.05], 0.007, BEAK, 4)
  }
}
