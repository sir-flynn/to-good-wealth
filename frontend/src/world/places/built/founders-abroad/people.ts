import type { Work } from '../kind'
import { chance } from '../../kit/random'
import { Clay, stand, type Station, type Three } from './Clay'

// Everybody who is at work here this afternoon. Limbs are drawn round their bones. Nobody in particular.

export type Pose = 'stand' | 'talk' | 'teach' | 'walk' | 'sit' | 'lean' | 'write' | 'ride' | 'carry'
export interface Somebody {
  at: Three
  /** Radians from where v grows, towards u. */
  turn: number
  pose: Pose
  /** A number that settles their clothes, hair and skin. */
  who: number
  /** A skirt or a dress, or trousers. */
  dress?: boolean
  top?: string
  /** What is on the head in place of hair. */
  wrap?: string
  helmet?: string
  apron?: boolean
  tall?: number
}

const SKINS = ['#5d3b29', '#6f4833', '#4a2e21', '#7f573d', '#3f281d', '#65422f']
/** Those who have already made the mistakes come from everywhere. */
const OTHERS = ['#c99270', '#8f6045', '#5d3b29', '#d6a583']
const HAIRS = ['#15110f', '#1c1512', '#100d0c', '#2a1d16']
const TOPS = ['#d9d3c6', '#c98a2c', '#4f7397', '#a8452f', '#3f6f5c', '#7c3f5c', '#e0c48a', '#35507a', '#b9603c', '#8fa58c']
const LEGS = ['#2a3244', '#3b352f', '#5a5245', '#22252c', '#6b5a48']
const SKIRTS = ['#7c3f5c', '#a8452f', '#35507a', '#c98a2c', '#3f6f5c']

interface Joints { hip: number; lean: number; legs: readonly [Leg, Leg]; arms: readonly [Arm, Arm] }
type Leg = readonly [knee: Three, foot: Three]
type Arm = readonly [elbow: Three, hand: Three]
const mirror = ([x, y, z]: Three): Three => [-x, y, z]
const DOWN: Arm = [[0.25, 1.13, -0.03], [0.23, 0.88, 0.06]]
const STANDING: readonly [Leg, Leg] = [[[0.1, 0.48, 0.03], [0.12, 0.06, 0]], [[-0.1, 0.48, 0.03], [-0.12, 0.06, 0.03]]]
const SITTING: readonly [Leg, Leg] = [[[0.12, 0.5, 0.42], [0.13, 0.06, 0.42]], [[-0.12, 0.5, 0.42], [-0.14, 0.06, 0.5]]]
const both = (arm: Arm): readonly [Arm, Arm] => [arm, [mirror(arm[0]), mirror(arm[1])]]
/** Where hips, knees, feet, elbows and hands are, for somebody 1.72 tall. Those who sit do so on a seat 0.45 high. */
const POSES: Record<Pose, Joints> = {
  stand: { hip: 0.92, lean: 0, legs: STANDING, arms: [DOWN, [[-0.26, 1.13, 0], [-0.1, 1.02, 0.2]]] },
  talk: { hip: 0.92, lean: 0.02, legs: STANDING, arms: [[[0.26, 1.15, 0.08], [0.2, 1.16, 0.34]], [[-0.25, 1.12, -0.03], [-0.16, 1.04, 0.2]]] },
  teach: { hip: 0.92, lean: 0, legs: STANDING, arms: [[[0.34, 1.34, 0.08], [0.56, 1.5, 0.18]], [[-0.26, 1.13, 0.03], [-0.14, 1.12, 0.27]]] },
  walk: { hip: 0.9, lean: 0.03, legs: [[[0.1, 0.5, 0.17], [0.11, 0.08, 0.3]], [[-0.1, 0.46, -0.02], [-0.11, 0.12, -0.33]]], arms: [[[0.25, 1.13, -0.14], [0.24, 0.9, -0.12]], [[-0.25, 1.14, 0.07], [-0.22, 0.95, 0.24]]] },
  carry: { hip: 0.92, lean: -0.02, legs: STANDING, arms: both([[0.27, 1.12, 0.07], [0.17, 1.02, 0.36]]) },
  sit: { hip: 0.53, lean: 0.03, legs: SITTING, arms: both([[0.25, 0.75, 0.08], [0.13, 0.62, 0.36]]) },
  lean: { hip: 0.53, lean: 0.13, legs: SITTING, arms: both([[0.27, 0.74, 0.24], [0.12, 0.8, 0.48]]) },
  write: { hip: 0.53, lean: 0.1, legs: SITTING, arms: [[[0.27, 0.74, 0.2], [0.1, 0.8, 0.46]], [[-0.26, 0.9, 0.2], [-0.08, 1.2, 0.3]]] },
  ride: { hip: 0.53, lean: 0.06, legs: [[[0.2, 0.47, 0.34], [0.2, 0.02, 0.18]], [[-0.2, 0.47, 0.34], [-0.2, 0.02, 0.18]]], arms: both([[0.3, 0.78, 0.26], [0.3, 0.68, 0.56]]) },
}

/** Draws somebody into the clay. */
export function somebody(clay: Clay, { at, turn, pose, who, dress = false, top, wrap, helmet, apron, tall }: Somebody, mentor = false) {
  const pick = <T>(list: readonly T[], n: number) => list[Math.abs(Math.floor(n)) % list.length]
  const skin = pick(mentor ? OTHERS : SKINS, who * 7 + 3)
  const hair = pick(HAIRS, who * 3)
  const shirt = top ?? pick(TOPS, who * 3 + 1)
  const cloth = dress ? pick(SKIRTS, who + 2) : pick(LEGS, who * 5)
  const { hip, lean, legs, arms } = POSES[pose]
  const size = tall ?? 0.95 + (who * 37 % 11) * 0.011
  const head = (who * 13 % 7 - 3) * 0.09
  clay.within(stand(at, turn, size), () => {
    const seated = hip < 0.7
    const up = (y: number) => hip + y
    clay.tube('skin', [[0, up(-0.07), -0.01, 0.165, 0.125], [0, up(0.06), lean * 0.15, 0.168, 0.12], [0, up(0.2), lean * 0.45, 0.152, 0.108], [0, up(0.38), lean * 0.8, 0.186, 0.118], [0, up(0.49), lean, 0.178, 0.098], [0, up(0.56), lean * 1.05, 0.08, 0.07]], shirt, 9, 9)
    const neck = lean * 1.1
    clay.tube('skin', [[0, up(0.52), neck, 0.055], [0, up(0.66), neck + 0.02, 0.05]], skin, 7, 1)
    if (dress && !seated) clay.tube('printed', [[0, up(0.1), 0.01, 0.172, 0.13], [0, up(-0.08), 0, 0.195, 0.16], [0, 0.55, 0.01, 0.2, 0.17], [0, 0.26, 0.01, 0.225, 0.19]], cloth, 10, 5)
    if (apron) clay.tube('skin', [[0, up(0.42), lean + 0.055, 0.1, 0.075], [0, up(0.1), 0.045, 0.165, 0.1], [0, 0.5, 0.06, 0.17, 0.12]], '#e8e1d2', 9, 4)
    legs.forEach(([knee, foot], i) => {
      const side = i ? -1 : 1
      const bare = dress && !seated
      const thick = dress && seated ? 1.25 : 1
      clay.tube('skin', [[side * 0.09, up(-0.04), 0, 0.088 * thick], [(side * 0.09 + knee[0]) / 2, (hip + knee[1]) / 2, knee[2] / 2, 0.08 * thick], [...knee, 0.06 * thick], [(knee[0] + foot[0]) / 2, (knee[1] + foot[1]) / 2, (knee[2] + foot[2]) / 2, 0.055], [foot[0], foot[1] + 0.03, foot[2], 0.042]], bare ? skin : cloth, 7, 6)
      clay.tube('skin', [[foot[0], foot[1] - 0.015, foot[2] - 0.07, 0.036, 0.03], [foot[0], foot[1] - 0.01, foot[2] + 0.04, 0.047, 0.036], [foot[0], foot[1] - 0.025, foot[2] + 0.17, 0.036, 0.02]], pick(['#2a211c', '#d8d2c4', '#5b3b2a', '#1f2126'], who + 1), 6, 2, [0, 1, 0])
    })
    arms.forEach(([elbow, hand], i) => {
      const side = i ? -1 : 1
      const shoulder: Station = [side * 0.17, up(0.465), lean, 0.066]
      const half = ([a, b, c]: Three, [d, e, f]: Three, t: number): Three => [a + (d - a) * t, b + (e - b) * t, c + (f - c) * t]
      const long = who % 3 === 0 // some have rolled up their sleeves
      const cuff = long ? half(elbow, hand, 0.82) : half([shoulder[0], shoulder[1], shoulder[2]], elbow, 0.72)
      clay.tube('skin', long ? [shoulder, [...half([shoulder[0], shoulder[1], shoulder[2]], elbow, 0.5), 0.055], [...elbow, 0.05], [...cuff, 0.04]] : [shoulder, [...half([shoulder[0], shoulder[1], shoulder[2]], elbow, 0.4), 0.062], [...cuff, 0.06]], shirt, 7, 5)
      clay.tube('skin', long ? [[...cuff, 0.03], [...hand, 0.028]] : [[...cuff, 0.046], [...elbow, 0.042], [...hand, 0.028]], skin, 6, 4)
      clay.ball('skin', hand, [0.034, 0.036, 0.046], skin, 6)
    })
    if (pose === 'write' || pose === 'lean' && who % 2) clay.within(stand([0.02, 0.6, 0.38], 0, 1, 0.25), () => { // a notebook on the knee
      clay.box('skin', [-0.11, 0, -0.08], [0.11, 0.014, 0.08], '#e4dfd2')
      clay.box('skin', [-0.11, -0.004, -0.085], [0.11, 0, 0.085], pick(TOPS, who + 4))
    })
    clay.within(stand([0, up(0.66), neck + 0.02], head, 1, lean * 1.2), () => {
      clay.ball('skin', [0, 0.095, 0.014], [0.076, 0.11, 0.092], skin, 11)
      clay.ball('skin', [0, 0.085, 0.104], [0.014, 0.018, 0.014], skin, 5)
      if (clay.fine > 0.8) for (const s of [-1, 1]) {
        clay.ball('skin', [0.03 * s, 0.112, 0.092], [0.011, 0.007, 0.006], '#120d0b', 5)
        clay.ball('skin', [0.076 * s, 0.09, 0.008], [0.01, 0.024, 0.017], skin, 5)
      }
      if (helmet) {
        clay.ball('paint', [0, 0.13, -0.008], [0.122, 0.125, 0.14], helmet, 11)
        clay.ball('paint', [0, 0.12, 0.062], [0.098, 0.05, 0.085], '#15181d', 9)
      } else if (wrap) {
        clay.ball('printed', [0, 0.155, -0.03], [0.096, 0.088, 0.108], wrap, 10)
        clay.ball('printed', [0, 0.215, -0.07], [0.062, 0.05, 0.062], wrap, 8)
      } else {
        clay.ball('skin', [0, 0.118, -0.014], [0.083, 0.105, 0.096], hair, 10) // cut close
        if (dress && who % 2) clay.ball('skin', [0, 0.2, -0.085], [0.052, 0.05, 0.052], hair, 8)
      }
    })
  })
}

/** Draws all of them at once. On small screens they have fewer sides. */
export function crowd({ to, whole, detail }: Work, people: readonly Somebody[], mentors: readonly Somebody[] = [], inside: readonly Somebody[] = []) {
  const clay = new Clay(whole ? 0.9 : detail.shadows ? 0.6 : 0.5)
  for (const each of people) somebody(clay, each)
  for (const each of mentors) somebody(clay, each, true)
  clay.raise(to, 'own people', { spare: 'detail' })
  // those within the rooms are seen through holes
  const few = new Clay(0.45)
  for (const each of inside) somebody(few, each)
  few.raise(to, 'own pupils', { spare: 'detail', casts: false })
}

/** A number for each, so that no two in a row look alike. */
export const numbers = (seed: number) => { const random = chance(seed); return () => Math.floor(random() * 1000) }
