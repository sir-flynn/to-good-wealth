import type { Point } from '../../kit/building/Faces'
import { mix, type Pencil } from './draw'

/** What somebody wears, and how they stand. Arms are given from the shoulder: where the elbow and the hand are, for the left and the right. */
export interface Somebody {
  skin: string
  hair: string
  top: string
  legs: string
  shoes: string
  arms: readonly [left: readonly [elbow: Point, hand: Point], right: readonly [elbow: Point, hand: Point]]
  /** How far ahead each foot is, and how high it stands. */
  feet?: readonly [left: readonly [ahead: number, up: number], right: readonly [ahead: number, up: number]]
  tie?: string
  marks?: string
  vest?: string
  /** Bands on the vest that shine in a lamp. */
  bright?: boolean
  skirt?: boolean
  bun?: boolean
  cap?: string
  short?: boolean
  turn?: number
  /** Sleeves to the elbow alone. */
  sleeves?: 'short'
}

const CLOTH = 'skin'
/** The trunk at each height: half its breadth and half its depth. */
const TRUNK: readonly (readonly [y: number, wide: number, deep: number, back: number])[] = [[0.84, 0.165, 0.118, 0], [0.94, 0.17, 0.122, 0], [1.06, 0.146, 0.104, 0.004], [1.18, 0.158, 0.112, 0], [1.32, 0.186, 0.122, -0.006], [1.42, 0.186, 0.104, -0.01], [1.485, 0.118, 0.075, -0.01], [1.53, 0.062, 0.06, -0.004]]

/** One person, 1.76 m tall, who looks towards z. Nobody in particular. */
export function somebody(pen: Pencil, who: Somebody, fine: boolean) {
  const sides = fine ? 12 : 8
  const { skin, hair, top, legs, shoes, arms, feet = [[0.03, 0], [-0.03, 0]], tie, marks, vest, skirt, bun, cap, sleeves, bright } = who
  const trunk = (grow: number) => (a: number, b: number): Point => {
    const t = Math.min(TRUNK.length - 1.001, b * (TRUNK.length - 1))
    const [p, q] = [TRUNK[Math.floor(t)], TRUNK[Math.floor(t) + 1]]
    const f = t % 1
    const ease = f * f * (3 - 2 * f) * 0.5 + f * 0.5
    const [y, w, d, z] = [0, 1, 2, 3].map((k) => mix(p[k], q[k], k ? ease : f))
    const turn = a * Math.PI * 2
    const square = (value: number) => Math.sign(value) * Math.abs(value) ** 0.85
    return [square(Math.sin(turn)) * (w + grow), y, z + square(Math.cos(turn)) * (d + grow)]
  }
  pen.sheet(CLOTH, sides, fine ? 11 : 7, trunk(0), (_, b) => (b < 0.14 ? legs : b > 0.965 ? skin : top))
  if (vest) pen.sheet(CLOTH, sides, 8, trunk(0.014), (_, b) => (bright && ((b > 0.3 && b < 0.38) || (b > 0.52 && b < 0.6)) ? '#dfe3e0' : vest), { from: [0, 0.16], to: [1, 0.84] })
  if (tie) {
    pen.quad(CLOTH, [-0.028, 1.06, 0.118], [0.028, 1.06, 0.118], [0.02, 1.44, 0.112], [-0.02, 1.44, 0.112], tie)
    pen.tri(CLOTH, [-0.028, 1.06, 0.118], [0, 1.01, 0.118], [0.028, 1.06, 0.118], tie)
  }
  for (const [i, side] of ([1, -1] as const).entries()) {
    const [ahead, up] = feet[i]
    const hip: Point = [side * 0.088, 0.88, 0]
    const ankle: Point = [side * 0.1, 0.09 + up, ahead]
    const knee: Point = [side * 0.096, 0.48 + up * 0.72, mix(0, ahead, 0.5) + 0.03 + up * 0.42]
    pen.tube(CLOTH, [hip, knee, ankle], skirt ? [0.07, 0.05, 0.034] : [0.09, 0.066, 0.056], skirt ? skin : legs, fine ? 9 : 6)
    pen.soft('gloss', [side * 0.1 - 0.045, up, ahead - 0.1], [side * 0.1 + 0.045, 0.095 + up, ahead + 0.175], shoes, 0.55, fine ? 5 : 3)
    const [elbow, hand] = arms[i]
    const shoulder: Point = [side * 0.178, 1.415, -0.008]
    const bare = sleeves === 'short'
    pen.tube(CLOTH, [shoulder, elbow, hand], [0.056, 0.044, 0.03], (_, b) => (b > (bare ? 0.42 : 0.94) ? skin : top), fine ? 8 : 5)
    pen.soft(CLOTH, [hand[0] - 0.034, hand[1] - 0.065, hand[2] - 0.03], [hand[0] + 0.034, hand[1] + 0.04, hand[2] + 0.045], skin, 0.7, fine ? 5 : 3)
    if (marks) for (const z of [0, 0.03]) pen.box(CLOTH, [side * 0.13 - 0.05, 1.462 - 0.006, z - 0.03], [side * 0.13 + 0.05, 1.478, z - 0.015], marks, '')
  }
  if (skirt) pen.sheet(CLOTH, sides, 3, (a, b) => {
    const t = a * Math.PI * 2
    const w = mix(0.175, 0.168, b)
    return [Math.sin(t) * w, mix(0.5, 0.96, b), Math.cos(t) * w * 0.76]
  }, legs)
  // the head: a skull, a jaw that narrows below, ears, a nose, and hair over it
  const head = (grow: number) => (a: number, b: number): Point => {
    const [t, h] = [a * Math.PI * 2, b * Math.PI]
    const y = -Math.cos(h)
    const narrow = y < 0 ? 1 - 0.3 * y * y : 1
    return [Math.sin(t) * Math.sin(h) * (0.078 + grow) * narrow, 1.655 + y * (0.122 + grow), 0.012 + Math.cos(t) * Math.sin(h) * (0.096 + grow) * narrow + (y < 0 ? 0.012 * y * y : 0)]
  }
  pen.tube(CLOTH, [[0, 1.48, -0.012], [0, 1.6, 0.002]], [0.056, 0.05], skin, fine ? 9 : 6, 1)
  pen.sheet(CLOTH, sides, fine ? 10 : 7, head(0), skin)
  const over = (low: number) => (a: number, b: number): Point => { // further down behind than in front
    const front = (Math.cos(a * Math.PI * 2) + 1) / 2
    return head(0.011)(a, mix(mix(low, 0.72, front ** 0.8), 1, b))
  }
  pen.sheet(CLOTH, sides, 5, over(0.34), hair)
  if (fine) {
    pen.soft(CLOTH, [-0.012, 1.63, 0.1], [0.012, 1.67, 0.128], skin, 0.8, 4)
    for (const side of [-1, 1]) {
      pen.soft(CLOTH, [side * 0.078 - 0.01, 1.62, -0.01], [side * 0.078 + 0.01, 1.685, 0.025], skin, 0.8, 4)
      pen.box(CLOTH, [side * 0.03 - 0.013, 1.668, 0.1], [side * 0.03 + 0.013, 1.676, 0.1055], '#2c221d', '')
    }
    pen.box(CLOTH, [-0.02, 1.594, 0.096], [0.02, 1.599, 0.101], '#8a4a40', '')
  }
  if (bun) pen.soft(CLOTH, [-0.045, 1.66, -0.15], [0.045, 1.75, -0.07], hair, 0.9, 5)
  if (cap) {
    pen.turned(CLOTH, [0, 1.71, 0.005], [0, 1.9, 0], [[0.1, 0], [0.102, 0.035], [0.132, 0.075], [0.125, 0.095], [0, 0.1]], cap, sides)
    pen.soft('gloss', [-0.07, 1.705, 0.07], [0.07, 1.722, 0.16], '#15171a', 0.6, 5)
    pen.box('gilt', [-0.015, 1.735, 0.103], [0.015, 1.765, 0.115], '#d6ab4e', '')
  }
}

const DOWN = [[[0.225, 1.14, -0.02], [0.215, 0.88, 0.05]], [[-0.225, 1.14, -0.02], [-0.215, 0.88, 0.05]]] as const
/** Those who are about this morning. */
export const CAST = {
  /** In shirt sleeves, four bars on the shoulders, a map under the arm. */
  pilot: { skin: '#c68f6c', hair: '#3a2c22', top: '#e6e6e2', legs: '#1f2735', shoes: '#15161a', tie: '#1f2735', marks: '#d0a545', cap: '#1f2735', arms: [[[0.24, 1.17, -0.02], [0.1, 1.13, 0.2]], DOWN[1]] },
  /** At the head of the steps, a hand held out towards the cabin. */
  attendant: { skin: '#8a5a3e', hair: '#1d1613', top: '#5a3a6b', legs: '#34233f', shoes: '#15161a', skirt: true, bun: true, tie: '#e0d6c4', arms: [[[0.25, 1.16, 0], [0.36, 1.1, 0.22]], DOWN[1]] },
  /** In a bright vest, looking up at the engine. */
  mechanic: { skin: '#d8a888', hair: '#7a5a3a', top: '#2c3848', legs: '#2c3848', shoes: '#2a241f', vest: '#d8e23a', bright: true, arms: [[[0.27, 1.25, 0.1], [0.2, 1.48, 0.24]], DOWN[1]] },
  /** You: a coat over the arm, and shoes on. */
  you: { skin: '#d8a888', hair: '#4a3526', top: '#31455e', legs: '#b7a88c', shoes: '#6a4028', arms: [[[0.235, 1.16, -0.05], [0.23, 0.98, 0.12]], [[-0.24, 1.16, 0], [-0.31, 1.06, 0.18]]], feet: [[0.16, 0.27], [-0.04, 0]] },
  driver: { skin: '#b98563', hair: '#8d8a86', top: '#33404e', legs: '#33404e', shoes: '#1d1b1a', vest: '#e27a2c', bright: true, arms: [[[0.24, 1.16, 0.06], [0.12, 1.02, 0.24]], [[-0.24, 1.16, 0.06], [-0.12, 1.02, 0.24]]] },
  /** One who brings lunch: a tray on the left hand. */
  waiter: { skin: '#c99a78', hair: '#2a211c', top: '#e8e6e0', legs: '#22242a', shoes: '#15161a', vest: '#2a2d35', arms: [[[0.24, 1.14, 0.05], [0.2, 1.2, 0.3]], DOWN[1]], feet: [[0.1, 0], [-0.12, 0.02]] },
} satisfies Record<string, Somebody>
