import { Matrix4, Vector3 } from 'three'
import { type Clay, mixed, type Station, stand, type Three, tone } from './Clay'
import { type Hair, head, type Mien } from './head'

export interface Person {
  /** Metres from the ground to the crown. */
  tall: number
  top: string
  /** Trousers, and boots of rubber. */
  legs: string
  boots: string
  skin: string
  hair: string
  cut: Hair
  /** What is worn over it all: a school's yellow tabard, or a raincoat with a hood. */
  over?: 'tabard' | 'coat'
  grown?: boolean
  sits?: boolean
  /** How far the body leans forward from the hips, and the head is turned to its left and bent down, all in degrees. */
  leans?: number
  look?: number
  nod?: number
  mien?: Mien
  /** The middle of each hand, the left one first, as metres for somebody 1.25 tall: to the left, up, and forward. */
  hands?: readonly [Three, Three]
  /** Which way the fingers of the left hand point and its palm looks, where that is not plain. The right one is the same, mirrored. */
  points?: Three
  palm?: Three
  /** How far fingers are bent: 0 is flat. */
  curl?: number
  /** Something in the hands: made where they are. */
  holds?(clay: Clay): void
}
const RAD = Math.PI / 180
const HANGS: readonly [Three, Three] = [[0.185, 0.46, 0.04], [-0.185, 0.47, 0.02]]
/** Somebody 1.25 high. A child is five and a half heads tall, with short legs; whoever has grown up is seven. */
const CHILD = { hip: 0.54, shoulder: 0.93, wide: 0.104, chin: 1.01, upper: 0.2, lower: 0.17, hand: 1, thick: 1 }
const GROWN = { hip: 0.62, shoulder: 1.005, wide: 0.128, chin: 1.07, upper: 0.23, lower: 0.195, hand: 0.96, thick: 1.02 }

const hill = (x: number, wide: number) => Math.exp(-((x / wide) ** 2))
const mud = (colour: string, dirt: number) => mixed(colour, '#5d4c36', dirt)

/** Somebody on a farm, facing +z. Nobody in particular. */
export function person(clay: Clay, { tall, top, legs, boots, skin, hair, cut, over, grown = false, sits = false, leans = 0, look = 0, nod = 0, mien, hands = HANGS, points, palm, curl = 0.5, holds }: Person) {
  const size = tall / 1.25
  /** Too small in the picture for cuffs and soles. */
  const plain = clay.fine < 0.4
  /** A face falls apart sooner than all else. */
  const finer = clay.fine > 0.4 && clay.fine < 0.5 ? 1.3 : 1
  const { hip: stands, shoulder, wide, chin, upper, lower, hand, thick } = grown ? GROWN : CHILD
  clay.within(stand([0, 0, 0], 0, size), () => {
    const hip = sits ? 0 : stands
    const shank = stands * 0.5
    for (const s of [-1, 1]) {
      const knee: Three = sits ? [0.085 * s, 0.03, 0.25] : [0.066 * s, shank + 0.01, 0.016 + s * 0.012]
      const ankle: Three = sits ? [0.088 * s, -0.19, 0.275] : [0.07 * s, 0.05, 0.004 + s * 0.02]
      const rim = new Vector3(...ankle).lerp(new Vector3(...knee), 0.72)
      // trousers bag at the knee, and gather where they go into the boot
      clay.tube('cloth', [[0.05 * s, hip + (sits ? 0.045 : 0.05), sits ? -0.03 : -0.004, 0.062, sits ? 0.062 : 0.076], [(0.056 * s + knee[0]) / 2, (hip + knee[1]) / 2 + (sits ? 0.045 : 0), knee[2] / 2, 0.066 * thick, 0.07 * thick], [knee[0], knee[1] + (sits ? 0.012 : 0), knee[2], 0.053], [rim.x, rim.y + 0.012, rim.z, 0.052], [rim.x, rim.y - 0.04, rim.z, 0.04]], legs, 9, 16, [0, 0, 1],
        (t, p) => 1 + 0.075 * Math.sin(t * 62 + p * 7) * (hill(t - 0.55, 0.09) + 0.9 * hill(t - 0.82, 0.07)) + 0.03 * Math.sin(t * 31 - p * 9) * hill(t - 0.15, 0.1))
      boot(clay, s, ankle, rim, boots)
    }
    clay.ball('cloth', [0, hip + 0.015, -0.006], [0.108, 0.072, 0.082], legs, 10)

    const bend = new Matrix4().makeTranslation(0, hip, 0).multiply(new Matrix4().makeRotationX(leans * RAD)).multiply(new Matrix4().makeTranslation(0, -stands, 0))
    clay.within(bend, () => {
      const w = grown ? 1.13 : 1
      const h = (share: number) => stands + (shoulder - stands) * share
      const coat = over === 'coat'
      const body = coat ? 1.1 : 1
      const hem = sits ? 0.02 : coat ? -0.3 : -0.08
      const shape = (more: number): Station[] => [[0, h(hem), 0, (coat ? 0.142 : 0.134) * w + more, (coat ? 0.118 : grown ? 0.124 : 0.108) + more], [0, h(0.08), 0, 0.118 * w * body + more, 0.096 * body + more], [0, h(0.36), 0.002, 0.108 * w * body + more, 0.088 * body + more], [0, h(0.68), 0.002, 0.115 * w * body + more, 0.087 * body + more], [0, h(0.9), -0.004, 0.108 * w * body + more, 0.073 * body + more], [0, h(1.02), -0.004, 0.076 * w + more * 0.6, 0.054 + more * 0.6], [0, h(1.05), 0, 0.05 + more * 0.3, 0.046 + more * 0.3]]
      const creased = (t: number, p: number) => 1 + 0.028 * Math.sin(t * 40 + Math.sin(p * 12.6) * 2.4) * (0.35 + hill(t - 0.36, 0.14)) + 0.02 * Math.sin(p * 44 + t * 5) * (1 - t) ** 2
      const shade = mixed(top, '#1d1820', 0.26)
      clay.tube(coat ? 'cloth' : 'knit', shape(0), (t, p) => shade.clone().lerp(tone(top), Math.min(1, 0.45 + t * 1.3 + Math.abs(p - 0.5) * 0.4)), 16, 18, [0, 0, 1], creased)
      if (coat) {
        for (const y of [0.1, 0.34, 0.58, 0.8]) clay.ball('plain', [0.012, h(y), 0.1 * body - 0.004 + 0.002 * y], [0.009, 0.009, 0.006], '#d8cfb8', 6)
        for (const s of [-1, 1]) clay.box('cloth', [0.07 * s - 0.034, h(0.02), 0.082], [0.07 * s + 0.034, h(0.07) + 0.01, 0.107], mixed(top, '#1d1820', 0.14).getStyle(), 'n')
        // the hood lies on the back
        clay.tube('cloth', [[-0.07, h(1.07), 0.012, 0.02, 0.016], [-0.062, h(1.02), -0.06, 0.03, 0.036], [0, h(0.94), -0.085, 0.036, 0.056], [0.062, h(1.02), -0.06, 0.03, 0.036], [0.07, h(1.07), 0.012, 0.02, 0.016]], top, 8, 12)
      } else if (!plain) clay.tube('knit', [[0, h(1.0), 0, 0.064, 0.054], [0, h(1.07), 0.003, 0.05, 0.047]], shade.getStyle(), 12, 2, [0, 0, 1])
      if (over === 'tabard') tabard(clay, shape(0.011).slice(0, -1).map((each, i): Station => (i ? each : [0, h(sits ? 0.07 : -0.13), 0, each[3] + 0.008, (each[4] ?? 0) + 0.01])), h)
      clay.tube('skin', [[0, h(1.0), 0, 0.036], [0, chin + 0.04, 0.008, 0.036]], skin, 8, 2, [0, 0, 1])

      // hands are given where they are in the world, so the lean is taken off them again
      const unbent = new Matrix4().makeRotationX(-leans * RAD)
      const back = ([x, y, z]: Three) => new Vector3(x, y - (sits ? 0 : stands), z).applyMatrix4(unbent).add(new Vector3(0, stands, 0))
      hands.forEach((given, i) => {
        const s = i ? -1 : 1
        const mirror = (v: Three) => new Vector3(v[0] * s, v[1], v[2]).applyMatrix4(unbent).normalize()
        const from = new Vector3(wide * s * w, h(0.94), -0.004)
        const middle = back(given)
        const way = points ? mirror(points) : middle.clone().sub(from).normalize().lerp(new Vector3(0, -0.15, middle.z > 0.12 ? 0.9 : 0.1), 0.35).normalize()
        const to = middle.clone().addScaledVector(way, -0.05 * hand)
        const far = Math.min(upper + lower - 0.004, from.distanceTo(to))
        const along = to.clone().sub(from).normalize()
        to.copy(from).addScaledVector(along, far)
        const a = (upper ** 2 - lower ** 2 + far ** 2) / (2 * far)
        const out = new Vector3(0.5 * s, -0.75, -0.45)
        const elbow = from.clone().addScaledVector(along, a).addScaledVector(out.addScaledVector(along, -out.dot(along)).normalize(), Math.sqrt(Math.max(0, upper ** 2 - a ** 2)))
        const between = (p: Vector3, q: Vector3, t: number, r: number, r2?: number): Station => [p.x + (q.x - p.x) * t, p.y + (q.y - p.y) * t, p.z + (q.z - p.z) * t, r, r2]
        const loose = coat ? 1.14 : 1
        const bent = far < upper + lower - 0.02 ? 1 : 0.35
        clay.tube(coat ? 'cloth' : 'knit', [[from.x * 0.5, from.y + 0.012, from.z, 0.034, 0.04], [from.x, from.y - 0.002, from.z, 0.047 * loose, 0.05 * loose], between(from, elbow, 0.55, 0.043 * loose), between(from, elbow, 1, 0.039 * loose), between(elbow, to, 0.5, 0.036 * loose), between(elbow, to, 0.96, 0.033 * loose)], top, 10, 19, [0, 1, 0.01],
          (t, p) => 1 + bent * 0.085 * Math.sin(t * 66 + p * 5) * hill(t - 0.6, 0.085) + 0.06 * Math.sin(t * 74) * hill(t - 0.93, 0.05))
        if (!plain) clay.tube(coat ? 'cloth' : 'knit', [between(elbow, to, 0.9, 0.032), between(elbow, to, 1.06, 0.03)], shade.getStyle(), 9, 1, [0, 1, 0.01])
        const faces = palm ? mirror(palm) : way.y < -0.7 ? new Vector3(-s, 0, 0.1) : new Vector3(-0.35 * s, -0.9, 0)
        handOf(clay, to, way, faces, s, hand, skin, curl)
      })
      clay.within(stand([0, chin - 0.012, 0.014], look * RAD, 1, nod * RAD), () => clay.plainly(finer, () => head(clay, { skin, hair, cut, cloth: cut === 'scarf' ? hair : top, mien, high: 1.25 - chin + 0.012, grown })))
    })
    holds?.(clay)
  })
}

/** A wellington: a wide shaft, a foot with a heel, and mud to the ankle. */
function boot(clay: Clay, s: number, [x, y, z]: Three, rim: Vector3, colour: string) {
  const foot = y - 0.05
  const dirty = (_: number, __: number, at: Vector3) => mud(colour, 0.75 * Math.max(0, 1 - (at.y - foot) / 0.085) ** 0.7 + 0.08)
  const out = 0.018 * s
  clay.tube('rubber', [[x, foot + 0.03, z - 0.008, 0.041, 0.046], [x, foot + 0.085, z - 0.006, 0.04, 0.044], [x + (rim.x - x) * 0.6, y + (rim.y - y) * 0.6, z + (rim.z - z) * 0.6, 0.05, 0.053], [rim.x, rim.y, rim.z, 0.058, 0.06], [rim.x, rim.y - 0.012, rim.z, 0.046]], dirty, 10, 9, [0, 0, 1])
  clay.tube('rubber', [[x - out * 0.4, foot + 0.034, z - 0.05, 0.03, 0.026], [x, foot + 0.045, z, 0.041, 0.042], [x + out * 0.6, foot + 0.038, z + 0.055, 0.042, 0.034], [x + out, foot + 0.033, z + 0.105, 0.04, 0.03], [x + out * 1.1, foot + 0.028, z + 0.132, 0.022, 0.018]], dirty, 9, 9)
  if (clay.fine >= 0.4) clay.tube('rubber', [[x - out * 0.4, foot + 0.009, z - 0.056, 0.034, 0.009], [x, foot + 0.009, z, 0.04, 0.009], [x + out, foot + 0.009, z + 0.1, 0.046, 0.009], [x + out * 1.1, foot + 0.009, z + 0.138, 0.026, 0.009]], '#3a3029', 6, 5)
}

/** A hand at the end of an arm: a palm, four fingers that bend together, and a thumb. Small ones have their fingers in one piece. */
function handOf(clay: Clay, wrist: Vector3, way: Vector3, palm: Vector3, s: number, size: number, skin: string, curl: number) {
  const back = palm.clone().negate()
  back.addScaledVector(way, -back.dot(way)).normalize()
  const across = new Vector3().crossVectors(back, way)
  const frame = new Matrix4().makeBasis(across, back, way).setPosition(wrist).scale(new Vector3(size, size, size))
  const inner = Math.sign(-s) // where the thumb is
  const tip = mixed(skin, '#c2604e', 0.22).getStyle()
  const warm = (t: number) => mixed(skin, tip, t)
  clay.within(frame, () => {
    clay.tube('skin', [[0, 0, -0.03, 0.019, 0.016], [0, 0, 0, 0.02, 0.0155], [0.001 * inner, -0.001, 0.03, 0.03, 0.0145], [0, -0.001, 0.062, 0.031, 0.0125], [0, -0.002, 0.074, 0.026, 0.01]], skin, 8, 7)
    const reach = (x: number, long: number, r: number, wide = r): Station[] => {
      const bent = (k: number) => curl * k
      const points: Station[] = [[x, -0.001, 0.064, wide, r]]
      let [y, z, a] = [-0.001, 0.064, 0]
      for (const [part, turn] of [[0.45, 0.9], [0.32, 1], [0.23, 0.7]]) {
        a += bent(turn)
        y -= Math.sin(a) * long * part
        z += Math.cos(a) * long * part
        points.push([x * (1 - 0.06 * points.length), y, z, wide * (1 - 0.07 * points.length), r * (1 - 0.07 * points.length)])
      }
      return points
    }
    if (clay.fine >= 1) for (const [x, long] of [[0.022, 0.052], [0.0075, 0.06], [-0.0075, 0.057], [-0.0215, 0.046]]) clay.tube('skin', reach(x * inner, long, 0.0086), warm, 6, 6)
    else clay.tube('skin', reach(0, 0.056, 0.0095, 0.029), warm, 7, 4)
    if (clay.fine >= 0.4) clay.tube('skin', [[0.016 * inner, -0.004, 0.012, 0.013], [0.036 * inner, -0.01, 0.034, 0.0105], [0.041 * inner, -0.016, 0.058, 0.0095], [0.038 * inner, -0.021, 0.074, 0.006]], warm, 6, 6)
  })
}

/** What a school puts on its children: yellow once, washed often and leaned on many a fence, with two grey bands that shine a little. */
function tabard(clay: Clay, shape: Station[], h: (share: number) => number) {
  const [YELLOW, BAND, EDGE] = ['#a9a548', '#a4a69f', '#7f7d3c']
  const foot = shape[0][1]
  const worn = (_: number, p: number, at: Vector3) => mixed(YELLOW, '#6f6238', 0.5 * Math.max(0, 1 - (at.y - foot) / 0.13) + 0.22 * Math.max(0, Math.sin(p * 31 + at.y * 47)))
  clay.tube('cloth', shape, worn, 16, 13, [0, 0, 1], (t, p) => 1 + 0.022 * Math.sin(p * 38 + t * 6) * (1 - t) + 0.012 * Math.sin(t * 34 + p * 8))
  const at = (y: number): Station => {
    const i = Math.max(0, shape.findIndex((each) => each[1] > y) - 1)
    const t = (y - shape[i][1]) / (shape[i + 1][1] - shape[i][1])
    const mix = (n: 3 | 4) => shape[i][n]! + (shape[i + 1][n]! - shape[i][n]!) * t + 0.005
    return [0, y, 0.002, mix(3), mix(4)]
  }
  for (const [y, high, colour] of [[h(0.3), 0.028, BAND], [h(0.52), 0.028, BAND], [foot + 0.004, 0.01, EDGE]] as const) clay.tube('cloth', [at(y), at(y + high)], colour, 16, 1, [0, 0, 1])
}

export const SKINS = ['#96664a', '#d9a886', '#b07a55', '#7a513b', '#e3b998', '#c4906a'] as const
export const HAIRS = ['#1d1512', '#6a452c', '#2a1c16', '#191210', '#a8763c', '#3a251a'] as const
export const TOPS = ['#8f4038', '#3e5f80', '#b98a3c', '#55785a', '#7a5470', '#3c4a68', '#b0654a', '#4a7c7a'] as const
export const LEGS = ['#3d4760', '#4f4d52', '#5f5042', '#343e4c'] as const
export const BOOTS = ['#a83a30', '#3b6b46', '#33588c', '#b8963a', '#3d3d41'] as const
const CUTS: readonly Hair[] = ['round', 'bob', 'tail', 'short', 'plaits', 'scarf', 'short', 'cap']

/** A child of a school class: every one its own. Most wear the school's tabard, and some a coat or a jumper alone. */
export const pupil = (i: number, more: Partial<Person> = {}): Person => ({
  tall: 1.16 + ((i * 7) % 5) * 0.04, top: TOPS[i * 3 % TOPS.length], legs: LEGS[i % LEGS.length], boots: BOOTS[i * 2 % BOOTS.length], skin: SKINS[i * 5 % SKINS.length],
  hair: CUTS[i % CUTS.length] === 'scarf' ? '#3f5f7f' : HAIRS[i % HAIRS.length], cut: CUTS[i % CUTS.length], over: i % 4 === 1 ? 'coat' : i % 4 === 3 ? undefined : 'tabard', mien: i % 3 ? 'plain' : 'laughs', ...more,
})
