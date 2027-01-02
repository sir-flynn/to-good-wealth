import type { Ring, Skin } from './loft'

type Joint = readonly [x: number, y: number, z: number]
/** Where the joints of somebody are, in metres from the ground under them, facing along z. Of a pair the first is on the left of the picture. */
export interface Stance { hips: Joint; chest: Joint; head: Joint; knees: readonly [Joint, Joint]; feet: readonly [Joint, Joint]; elbows: readonly [Joint, Joint]; hands: readonly [Joint, Joint] }
export interface Clothes { coat: string; legs: string; boots: string; hat?: string; hair?: string; skin: string; /** High boots, as riders wear. */ high?: boolean; helmet?: boolean }

export const STANCES = {
  standing: { hips: [0, 0.94, 0], chest: [0, 1.36, 0.01], head: [0, 1.66, 0.03], knees: [[-0.1, 0.5, 0.03], [0.1, 0.5, 0.02]], feet: [[-0.11, 0.07, 0], [0.12, 0.07, 0.02]], elbows: [[-0.27, 1.12, -0.03], [0.27, 1.12, -0.02]], hands: [[-0.25, 0.88, 0.08], [0.25, 0.88, 0.07]] },
  /** Walks with one hand before it, as one who leads a horse. */
  leading: { hips: [0, 0.94, 0], chest: [0, 1.36, 0.04], head: [0, 1.66, 0.08], knees: [[-0.09, 0.52, 0.16], [0.09, 0.5, -0.02]], feet: [[-0.1, 0.08, 0.28], [0.1, 0.12, -0.3]], elbows: [[-0.27, 1.13, -0.06], [0.28, 1.12, 0.02]], hands: [[-0.25, 0.92, 0.1], [0.34, 1.24, 0.2]] },
  /** Both hands low before it, on the handles of a barrow. */
  pushing: { hips: [0, 0.93, 0], chest: [0, 1.33, 0.12], head: [0, 1.61, 0.22], knees: [[-0.09, 0.52, 0.18], [0.09, 0.48, -0.06]], feet: [[-0.1, 0.08, 0.26], [0.1, 0.13, -0.38]], elbows: [[-0.27, 1.06, 0.04], [0.27, 1.06, 0.04]], hands: [[-0.27, 0.8, 0.2], [0.27, 0.8, 0.2]] },
  /** Both arms on a rail, and a mug in one hand. */
  leaning: { hips: [0, 0.93, -0.12], chest: [0, 1.32, 0.08], head: [0, 1.61, 0.17], knees: [[-0.1, 0.5, -0.06], [0.1, 0.5, 0.02]], feet: [[-0.12, 0.07, -0.16], [0.12, 0.07, 0.02]], elbows: [[-0.27, 1.16, 0.28], [0.26, 1.17, 0.28]], hands: [[-0.08, 1.24, 0.42], [0.12, 1.33, 0.4]] },
  /** Folded over the neck of a horse that jumps. */
  jumping: { hips: [0, 1.92, -0.06], chest: [0, 2.14, 0.3], head: [0, 2.38, 0.56], knees: [[-0.31, 1.46, 0.28], [0.31, 1.46, 0.28]], feet: [[-0.33, 1.08, 0], [0.33, 1.08, 0]], elbows: [[-0.25, 1.86, 0.46], [0.25, 1.86, 0.46]], hands: [[-0.1, 1.76, 0.78], [0.1, 1.76, 0.78]] },
  riding: { hips: [0, 1.72, -0.04], chest: [0, 2.12, 0], head: [0, 2.44, 0.04], knees: [[-0.31, 1.42, 0.24], [0.31, 1.42, 0.24]], feet: [[-0.34, 0.98, 0.04], [0.34, 0.98, 0.04]], elbows: [[-0.24, 1.88, 0.06], [0.24, 1.88, 0.06]], hands: [[-0.08, 1.72, 0.34], [0.08, 1.72, 0.34]] },
} satisfies Record<string, Stance>

const between = (a: Joint, b: Joint, t: number): Joint => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]

/** Somebody, and nobody in particular. */
export function figure(s: Skin, { hips, chest, head, knees, feet, elbows, hands }: Stance, { coat, legs, boots, hat, hair = '#3a281e', skin, high, helmet }: Clothes, fine: boolean) {
  const [sides, steps] = fine ? [9, 2] : [6, 1]
  const r = (at: Joint, w: number, h = w, colour?: string): Ring => [...at, w, h, colour]
  const neck = between(chest, head, 0.5)
  for (const i of [0, 1] as const) {
    const side = i ? 1 : -1
    const hip: Joint = [hips[0] + side * 0.085, hips[1], hips[2]]
    const [knee, foot] = [knees[i], feet[i]]
    s.tube([r([hip[0], hip[1] + 0.05, hip[2]], 0.095, 0.11), r(between(hip, knee, 0.35), 0.088, 0.098), r(between(hip, knee, 0.8), 0.062, 0.068), r(knee, 0.058, 0.062), ...(high ? [r(between(knee, foot, 0.06), 0.06, 0.066, boots)] : []), r(between(knee, foot, 0.35), 0.058, 0.066), ...(high ? [] : [r(between(knee, foot, 0.8), 0.05, 0.056), r(between(knee, foot, 0.82), 0.05, 0.055, boots)]), r(foot, 0.042, 0.048)], { sides, steps, colour: legs })
    s.tube([[foot[0], foot[1] - 0.012, foot[2] - 0.07, 0.03, 0.035], [foot[0], foot[1] - 0.018, foot[2], 0.043, 0.045], [foot[0] + side * 0.012, foot[1] - 0.035, foot[2] + 0.12, 0.046, 0.03], [foot[0] + side * 0.014, foot[1] - 0.045, foot[2] + 0.19, 0.022, 0.014]], { sides: 6, steps, colour: boots })
    const shoulder: Joint = [chest[0] + side * 0.158, chest[1] + 0.045, chest[2]]
    const [elbow, hand] = [elbows[i], hands[i]]
    s.tube([r([chest[0] + side * 0.06, chest[1] + 0.06, chest[2]], 0.07, 0.075), r([shoulder[0] - side * 0.02, shoulder[1] + 0.012, shoulder[2]], 0.074, 0.08), r(between(shoulder, elbow, 0.14), 0.066, 0.07), r(between(shoulder, elbow, 0.5), 0.055, 0.058), r(elbow, 0.046), r(between(elbow, hand, 0.55), 0.041), r(between(elbow, hand, 0.9), 0.034), r(between(elbow, hand, 0.92), 0.027, 0.027, skin), r(hand, 0.034, 0.04), r(between(elbow, hand, 1.25), 0.016)], { sides: fine ? 7 : 5, steps: 1, colour: coat })
  }
  const hem = hips[1] - Math.min(feet[0][1], feet[1][1]) > 0.85 && hips[1] < 1.2 ? 0.17 : 0.07 // a coat hangs over the hips of those who stand
  s.tube([r([hips[0], hips[1] - hem - 0.02, hips[2] + 0.01], 0.19, 0.15), r([hips[0], hips[1] - hem, hips[2] + 0.01], 0.2, 0.158), r(hips, 0.188, 0.142), r(between(hips, chest, 0.45), 0.145, 0.108), r(chest, 0.184, 0.122), r([chest[0], chest[1] + 0.07, chest[2]], 0.17, 0.1), r(between(chest, neck, 0.85), 0.105, 0.078), r(between(chest, neck, 1.05), 0.06, 0.062)], { sides, steps, colour: coat })
  s.tube([r(between(chest, neck, 0.75), 0.052), r(between(neck, head, 0.55), 0.05)], { sides: 7, steps: 1, colour: skin })
  const [x, y, z] = head
  s.tube([[x, y - 0.125, z + 0.036, 0.036, 0.042], [x, y - 0.08, z + 0.022, 0.064, 0.082], [x, y, z + 0.01, 0.08, 0.1], [x, y + 0.07, z, 0.075, 0.092], [x, y + 0.12, z - 0.005, 0.03, 0.04]], { sides, steps, colour: skin })
  s.tube([[x, y - 0.06, z - 0.045, 0.055, 0.04], [x, y + 0.02, z - 0.032, 0.088, 0.088], [x, y + 0.085, z - 0.016, 0.083, 0.096], [x, y + 0.125, z - 0.01, 0.03, 0.035]], { sides, steps, colour: hair })
  if (fine) { // no portrait: a nose, and the shade of eyes and mouth
    s.tube([[x, y + 0.022, z + 0.1, 0.01, 0.012], [x, y - 0.018, z + 0.122, 0.016, 0.014], [x, y - 0.034, z + 0.104, 0.012, 0.008]], { sides: 5, steps: 1, colour: skin })
    for (const side of [-1, 1]) s.ball(x + side * 0.032, y + 0.018, z + 0.094, 0.009, 0.005, 0.005, '#4a342b', 5)
    s.ball(x, y - 0.062, z + 0.088, 0.018, 0.004, 0.005, '#9a6153', 5)
  }
  if (!hat) return
  s.tube(helmet ? [[x, y + 0.03, z - 0.008, 0.094, 0.112], [x, y + 0.085, z - 0.01, 0.097, 0.116], [x, y + 0.14, z - 0.012, 0.075, 0.09], [x, y + 0.168, z - 0.012, 0.03, 0.036]] : [[x, y + 0.04, z - 0.01, 0.094, 0.112], [x, y + 0.085, z - 0.01, 0.105, 0.126], [x, y + 0.135, z + 0.004, 0.094, 0.118], [x, y + 0.158, z + 0.006, 0.03, 0.045]], { sides, steps, colour: hat })
  s.tube([[x, y + 0.06, z + 0.07, 0.085, 0.016], [x, y + 0.05, z + 0.15, 0.068, 0.009], [x, y + 0.044, z + 0.178, 0.03, 0.005]], { sides: 6, steps: 1, colour: hat })
}
