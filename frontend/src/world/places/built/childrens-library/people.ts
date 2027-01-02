import { Color, Matrix4 } from 'three'
import type { Random } from '../../kit/random'
import type { Work } from '../kind'
import { finely } from './measures'
import { type At, Solid } from './Solid'

// Children and those who came with them, nobody in particular. Each is made by itself, with clothes, hair and a face of their own, and all who are
// near each other become one thing to draw. They face the south as made, and a body is a metre tall until it is set down.

export type Pose = 'carpet' | 'seat' | 'stand' | 'walk' | 'run' | 'reach' | 'wave' | 'hold' | 'push' | 'ride' | 'slide' | 'kneel'
export interface Person {
  at: readonly [u: number, y: number, v: number]; turn: number; pose: Pose
  /** Metres from head to foot, were everybody to stand up. Who is taller than 1.45 is grown up. */
  tall: number
  colour?: string
  /** Seen from close by: hands with thumbs, and a whole face. */
  near?: boolean
  /** Seen only from so far off that fewer corners do. */
  far?: boolean
}

const RAD = Math.PI / 180
const SKINS = ['#d6a688', '#bb8d6b', '#7d5640', '#dcb59b', '#997053', '#5a4032']
const HAIRS = ['#3f2819', '#a8803f', '#1b1513', '#6b4023', '#8a5a2c', '#241a16']
const TROUSERS = ['#2f3d58', '#4d4a50', '#26282e', '#6a5b49', '#3c4f63', '#7c7566']
const SHOES = ['#d6d2c6', '#9c2f24', '#2b2b2e', '#c4922a', '#3b5d7c', '#5f4632']
export const JUMPERS = ['#b93a2e', '#cf9a2c', '#34699a', '#3f7d57', '#c9633a', '#6f4a80', '#d9d2c2', '#2f7d7d', '#c77389', '#3a4470', '#8fa65a']
const COATS = ['#3b4763', '#7a4a3c', '#5b6b5a', '#8b8478', '#a8503f', '#2f3137', '#b79a6c', '#516f86']

const toned = new Map<string, string>()
/** The same colour in more or less light. */
export function shade(hex: string, by: number) {
  const key = `${hex}${by}`
  let found = toned.get(key)
  if (!found) toned.set(key, found = `#${new Color(hex).multiplyScalar(by).getHexString()}`)
  return found
}

/** Degrees: a thigh and an upper arm swing forwards and outwards, a knee and an elbow bend. */
interface Stance { lean?: number; nod?: number; legs: readonly (readonly [forward: number, out: number, knee: number])[]; arms: readonly (readonly [forward: number, out: number, elbow: number])[]; /** How high the hips are, where it is not the feet that bear the weight. */ hip?: number }
const STANCES: Record<Pose, Stance> = {
  stand: { lean: 1, legs: [[2, 4, 3], [-2, 5, 4]], arms: [[3, 9, 14], [8, 10, 26]] },
  walk: { lean: 4, legs: [[25, 2, 8], [-16, 2, 30]], arms: [[-22, 9, 16], [22, 9, 32]] },
  run: { lean: 14, legs: [[58, 3, 66], [-26, 3, 58]], arms: [[-48, 14, 84], [44, 14, 88]] },
  seat: { lean: 7, hip: 0.055, legs: [[84, 6, 82], [80, 9, 72]], arms: [[28, 8, 62], [34, 10, 58]] },
  carpet: { lean: 20, nod: -14, hip: 0.07, legs: [[68, 58, 132], [72, 56, 126]], arms: [[38, 12, 40], [34, 14, 48]] },
  reach: { lean: 5, nod: -8, legs: [[6, 6, 6], [-8, 7, 4]], arms: [[118, 14, 18], [40, 10, 54]] },
  wave: { lean: 0, legs: [[2, 6, 3], [-3, 7, 4]], arms: [[168, 26, 20], [8, 10, 20]] },
  hold: { lean: 1, legs: [[3, 5, 3], [-3, 6, 4]], arms: [[78, 8, 92], [6, 10, 22]] },
  push: { lean: 9, legs: [[22, 2, 8], [-20, 2, 30]], arms: [[46, 5, 30], [46, 5, 30]] },
  ride: { lean: 10, legs: [[8, 2, 12], [-34, 3, 26]], arms: [[62, 4, 14], [62, 4, 14]] },
  slide: { lean: -16, hip: 0.06, legs: [[92, 8, 10], [88, 10, 16]], arms: [[158, 18, 12], [150, 24, 16]] },
  kneel: { lean: 16, nod: 8, legs: [[88, 9, 88], [4, 6, 94]], arms: [[52, 8, 22], [40, 10, 46]] },
}

interface Looks { skin: string; hair: string; top: string; legs: string; shoes: string; /** What is worn: 0 a jumper, 1 short sleeves and shorts, 2 a dress, 3 a long coat. */ wears: number; /** 0 short, 1 a bob, 2 a tail, 3 a bun, 4 curls, 5 a woollen hat. */ style: number }

/** One of them, with `sides` corners to a limb. */
function body(s: Solid, { tall, pose, near }: Person, { skin, hair, top, legs: below, shoes, wears, style }: Looks, sides: number) {
  const grown = tall > 1.45
  const { lean = 0, nod = 0, legs, arms, hip } = STANCES[pose]
  const fine = sides > 6
  // children have shorter legs, rounder middles and heads that are large for them
  const [shin, thigh, foot, back, head, wide] = grown ? [0.225, 0.235, 0.04, 0.325, 0.135, 1] : [0.19, 0.2, 0.04, 0.33, 0.186, 0.98]
  const way = (forward: number, out: number, side: number): At => [side * Math.sin(out * RAD) , -Math.cos(forward * RAD) * Math.cos(out * RAD), Math.sin(forward * RAD) * Math.cos(out * RAD)]
  const along = ([x, y, z]: At, [a, b, c]: At, by: number): At => [x + a * by, y + b * by, z + c * by]
  const bones = legs.map(([forward, out, knee], i) => {
    const from: At = [(i ? 1 : -1) * 0.05 * wide, 0, 0]
    const bend = along(from, way(forward, out, i ? 1 : -1), thigh)
    return [from, bend, along(bend, way(forward - knee, out > 20 ? -out * 0.9 : 0, i ? 1 : -1), shin)] as const
  })
  const H = hip ?? foot - Math.min(...bones.flatMap(([, knee, ankle]) => [knee[1] - 0.004, ankle[1]]))
  const lift = ([x, y, z]: At): At => [x, y + H, z]
  const tilt = (y: number): At => [0, H + y * Math.cos(lean * RAD), y * Math.sin(lean * RAD)]

  // trousers, shorts or bare legs, and shoes with soles
  const bare = wears === 1 || wears === 2
  bones.forEach((bone, i) => {
    const [a, b, c] = bone.map(lift)
    const mid = (p: At, q: At, t: number): At => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]
    const r = wide * (grown ? 1 : 0.98)
    if (bare) {
      s.pipe('dressed', [mid(a, b, 0.4), b, mid(b, c, 0.4), c], [0.041 * r, 0.032 * r, 0.032 * r, 0.02 * r], skin, sides)
      if (wears === 1) s.pipe('dressed', [a, mid(a, b, 0.5), mid(a, b, 0.92)], [0.056 * r, 0.054 * r, 0.05 * r], below, sides)
      if (fine) s.pipe('dressed', [mid(b, c, 0.8), c], 0.024 * r, '#d9d5ca', sides)
    } else s.pipe('dressed', fine ? [a, mid(a, b, 0.55), mid(a, b, 0.95), mid(b, c, 0.12), mid(b, c, 0.6), mid(b, c, 1.04)] : [a, b, c], fine ? [0.056 * r, 0.05 * r, 0.042 * r, 0.04 * r, 0.035 * r, 0.034 * r] : [0.055 * r, 0.041 * r, 0.033 * r], below, sides)
    const [forward, , knee] = legs[i]
    const pitch = hip && pose !== 'slide' ? 0 : Math.max(-60, Math.min(60, (forward - knee) * (pose === 'slide' ? 0.9 : 0.55))) * RAD
    const was = s.place.clone()
    s.place = was.clone().multiply(new Matrix4().makeTranslation(c[0], c[1] - 0.012, c[2])).multiply(new Matrix4().makeRotationX(-pitch)).multiply(new Matrix4().makeRotationY((i ? 1 : -1) * 0.14))
    if (fine) s.ball('dressed', [0, -0.004, 0.026], [0.029, 0.027, 0.058], shoes, 7)
    else s.pipe('dressed', [[0, 0, -0.026], [0, -0.004, 0.02], [0, -0.014, 0.084]], [0.022, 0.03, 0.008], shoes, 4)
    if (fine) s.ball('dressed', [0, -0.021, 0.027], [0.031, 0.009, 0.061], '#d8d4c8', 6)
    s.place = was
  })

  // the body: its rings are wider than deep, and it is drawn in at the waist and the neck
  const belly = grown ? 1 : 1.07
  const rings: readonly (readonly [y: number, across: number, deep: number, light: number])[] = [
    [-0.045, 0.088, 0.066, 0.72], [0.01, 0.098 * belly, 0.072 * belly, 0.86], [0.1, 0.089 * belly, 0.064 * belly, 1], [0.2, 0.101, 0.068, 1], [0.262, 0.109, 0.066, 1.04], [0.298, 0.094, 0.055, 1.08], [0.32, 0.05, 0.042, 1.04], [0.332, 0.037, 0.036, 0.8],
  ]
  const use = fine ? rings : rings.filter((_, i) => (sides > 4 ? i !== 3 && i !== 6 && i !== 1 : i % 2 === 0 && i < 6 || i === 5 || i === 7))
  const ring = (a: number, j: number): At => {
    const [y, across, deep] = use[j]
    const [, h, z] = tilt(y * back / 0.332)
    return [Math.sin(a) * across * wide, h, z + Math.cos(a) * deep * wide]
  }
  const round = (a: number, t: number): At => {
    const j = Math.min(use.length - 2, Math.floor(t * (use.length - 1)))
    const [p, q] = [ring(a, j), ring(a, j + 1)]
    const f = t * (use.length - 1) - j
    return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, p[2] + (q[2] - p[2]) * f]
  }
  if (fine) s.ball('dressed', lift([0, 0.005, 0]), [0.09 * wide, 0.058, 0.066 * wide], wears === 2 ? top : below, sides)
  s.skin('dressed', fine ? sides + 2 : 6, use.length - 1, (u, t) => round(u * Math.PI * 2, t), (_, j) => shade(top, use[j][3]))
  if (wears > 1) { // a skirt that swings, or the tails of a coat
    const [deep, flare] = wears === 2 ? [grown ? 0.24 : 0.17, 0.155] : [0.16, 0.118]
    const sits = Boolean(hip)
    s.skin('dressed', sides + 4, 2, (u, t) => {
      const a = u * Math.PI * 2
      const pleat = 1 + (fine ? 0.05 * Math.cos(a * 7) * t : 0)
      const r = 0.088 + (flare - 0.088) * t
      const y = 0.09 - t * (sits ? 0.11 : deep + 0.06)
      const spread = sits ? 1 + t * 0.35 : 1
      return [Math.sin(a) * r * pleat * spread * wide, H + y, Math.cos(a) * r * 0.8 * pleat * spread * wide + (sits ? t * 0.07 : 0)]
    }, (_, j) => shade(top, [1, 0.94, 0.84][j]), { flip: true })
  }
  if (fine && wears !== 2) s.pipe('dressed', Array.from({ length: 9 }, (_, i): At => { // the hem
    const [x, y, z] = ring(i / 8 * 2 * Math.PI, 1)
    return [x * 1.015, y - 0.028, z * 1.02]
  }), 0.008, shade(top, 0.8), 4)

  // sleeves from round shoulders down to the cuffs, and hands
  const shoulder = back * 0.865
  arms.forEach(([forward, out, elbow], i) => {
    const side = i ? 1 : -1
    const [, y, z] = tilt(shoulder)
    const from: At = [side * 0.097 * wide, y, z]
    const upper = grown ? 0.155 : 0.135
    const bend = along(from, way(forward, out, side), upper)
    const hand = along(bend, way(forward + elbow, out > 12 && forward > 100 ? out : -out * 0.9, side), upper * 0.93)
    const r = wide * (grown ? 1 : 0.95)
    const mid = (p: At, q: At, t: number): At => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]
    if (fine) s.ball('dressed', from, [0.041 * r, 0.041 * r, 0.041 * r], shade(top, 1.03), 7)
    else s.pipe('dressed', [[from[0] - side * 0.03, y + 0.022, z], from], [0.012, 0.04 * r], shade(top, 1.03), 4)
    if (bare) {
      s.pipe('dressed', [mid(from, bend, 0.3), bend, hand], [0.026 * r, 0.023 * r, 0.017 * r], skin, sides)
      s.pipe('dressed', [from, mid(from, bend, 0.3), mid(from, bend, 0.58)], [0.04 * r, 0.038 * r, 0.037 * r], top, sides)
    } else {
      s.pipe('dressed', fine ? [from, mid(from, bend, 0.5), bend, mid(bend, hand, 0.5), hand] : [from, bend, hand], fine ? [0.04 * r, 0.036 * r, 0.032 * r, 0.029 * r, 0.026 * r] : [0.04 * r, 0.032 * r, 0.026 * r], top, sides)
      if (near) s.pipe('dressed', [mid(bend, hand, 0.9), mid(bend, hand, 1.02)], 0.029 * r, shade(top, 0.82), sides)
    }
    if (sides < 5) return
    const on = mid(bend, hand, 1.17)
    s.pipe('dressed', near ? [hand, mid(bend, hand, 1.1), on, mid(bend, hand, 1.34)] : [hand, on, mid(bend, hand, 1.34)], near ? [0.014 * r, 0.021 * r, 0.02 * r, 0.006] : [0.016 * r, 0.022 * r, 0.008], skin, near ? 6 : 4)
    if (near) s.pipe('dressed', [mid(bend, hand, 1.06), [on[0] - side * 0.018, on[1] + 0.004, on[2] + 0.014]], [0.01, 0.006], skin, 4)
  })

  // the head, on a neck, looking a little up or down
  const [, ny, nz] = tilt(back)
  s.pipe('dressed', [[0, ny - 0.02, nz - 0.004], [0, ny + 0.035, nz + 0.006]], grown ? 0.029 : 0.027, shade(skin, 0.86), sides)
  const [h, hy, hz] = [head / 2, ny + 0.018 + head * 0.47, nz + 0.016]
  const was = s.place.clone()
  s.place = was.clone().multiply(new Matrix4().makeTranslation(0, hy, hz)).multiply(new Matrix4().makeRotationX(nod * RAD))
  const [hw, hd] = [h * (grown ? 0.76 : 0.84), h * (grown ? 0.88 : 0.93)]
  const skull = (a: number, up: number, out = 1): At => {
    const low = Math.max(0, -Math.sin(up))
    const jaw = 1 - 0.3 * low ** 1.4
    return [Math.sin(a) * Math.cos(up) * hw * jaw * out, Math.sin(up) * h * out, Math.cos(a) * Math.cos(up) * hd * (1 - 0.12 * low) * out + low * h * 0.09]
  }
  s.skin('dressed', fine ? sides + 4 : sides + 2, fine ? 7 : sides - 1, (u, t) => skull(u * Math.PI * 2, (t - 0.5) * Math.PI), skin)
  // hair, from the crown down to where it ends on each side
  const long = [-0.3, -0.95, -0.25, -0.3, -0.5, 0.05][style]
  const thick = [0.13, 0.15, 0.1, 0.09, 0.28, 0.14][style]
  const ends = (a: number) => {
    const front = Math.max(0, Math.cos(a)) ** 0.55
    return long + (0.62 - long) * (Math.abs(Math.sin(a)) > 0.9 && style !== 1 ? 0.45 : front)
  }
  s.skin('dressed', fine ? sides + 5 : sides + 2, fine ? 5 : sides - 2, (u, t) => {
    const a = u * Math.PI * 2
    const up = Math.PI / 2 - (1 - t) * (Math.PI / 2 - ends(a))
    const curl = style === 4 ? 0.05 * Math.sin(a * 6) * Math.cos(up * 7) : 0
    return skull(a, up, 1.02 + (thick + curl) * (0.35 + 0.65 * Math.min(1, t * 3)))
  }, style === 5 ? shade(top, 0.75) : (i, j) => shade(hair, 0.86 + 0.1 * ((i * 7 + j * 3) % 4)))
  if (style === 2) s.pipe('dressed', [[0, h * 0.5, -hd * 1], [0, h * 0.35, -hd * 1.45], [0, -h * 0.5, -hd * 1.5], [0, -h * 1.05, -hd * 1.3]], [0.016, 0.024, 0.02, 0.004], hair, sides)
  if (style === 3) s.ball('dressed', [0, h * 0.72, -hd * 0.85], [h * 0.36, h * 0.34, h * 0.34], hair, sides)
  if (style === 5) s.ball('dressed', [0, h * 1.16, -hd * 0.1], [h * 0.22, h * 0.2, h * 0.22], '#e6dfd0', 6)
  if (near || fine) {
    for (const side of [-1, 1]) {
      const eye = skull(side * 0.4, 0.04, 0.985)
      if (near) s.ball('dressed', eye, [h * 0.125, h * 0.082, h * 0.05], '#e9e2d8', 6)
      s.ball('dressed', [eye[0], eye[1], eye[2] + h * 0.026], [h * 0.068, h * 0.078, h * 0.045], '#2a1d17', 6)
      s.ball('dressed', skull(side * 1.52, -0.02, 1.02), [h * 0.07, h * 0.19, h * 0.12], shade(skin, 0.93), 5)
      if (near) s.pipe('dressed', [skull(side * 0.6, 0.27, 1.005), skull(side * 0.42, 0.33, 1.012), skull(side * 0.2, 0.29, 1.005)], [0.0025, 0.0042, 0.003], shade(hair, 0.9), 4)
    }
    s.pipe('dressed', [[0, h * 0.1, hd * 0.97], [0, -h * 0.1, hd * 1.08], [0, -h * 0.19, hd * 1.0]], [0.003, h * 0.095, h * 0.05], shade(skin, 0.97), 6)
    if (near) s.pipe('dressed', [skull(-0.3, -0.5, 1.005), skull(0, -0.58, 1.012), skull(0.3, -0.5, 1.005)], [0.0015, 0.0045, 0.0015], '#a4564b', 4)
  }
  s.place = was
}

const pick = <T>(list: readonly T[], random: Random) => list[Math.floor(random() * list.length)]

/** Sets them all down as one thing to draw. `plainer` is for those who mostly show their backs. */
export function people({ to, random, detail }: Work, all: readonly Person[], name = 'own people', plainer = false) {
  const whole = finely(detail)
  const s = new Solid(6)
  for (const each of all) {
    const grown = each.tall > 1.45
    const near = Boolean(each.near) && whole
    const skin = Math.floor(random() * SKINS.length)
    const looks: Looks = {
      skin: SKINS[skin], hair: grown && random() < 0.16 ? '#8d8880' : skin % 3 === 2 ? '#1b1513' : pick(HAIRS, random), legs: pick(TROUSERS, random), shoes: pick(SHOES, random),
      top: each.colour ?? pick(grown ? [...COATS, ...JUMPERS] : JUMPERS, random), wears: each.pose === 'carpet' ? random() < 0.7 ? 0 : 1 : pick(grown ? [0, 0, 3, 3, 2, 0] : [0, 0, 1, 2, 0, 1], random), style: pick(grown ? [0, 0, 1, 2, 3, 4, 0] : [0, 0, 1, 2, 4, 5, 2], random),
    }
    s.place = new Matrix4().makeTranslation(...each.at).multiply(new Matrix4().makeRotationY(each.turn)).multiply(new Matrix4().makeScale(each.tall, each.tall, each.tall))
    body(s, { ...each, near }, looks, near ? detail.mouldings ? 8 : 6 : whole && !plainer && !each.far ? 5 : 4)
  }
  if (all.length) s.raise(to, name, whole ? {} : { casts: false })
}
