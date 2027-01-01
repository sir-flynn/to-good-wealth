import { type Clay, mixed, stand, type Station, type Three } from './Clay'

export interface Friend {
  shirt: string
  trousers: string
  hat: string
  band: string
  skin: string
  hair: string
  /** Radians the head is turned to its left, and lifted. */
  look: number
  lift: number
  /** What the arms do: the long lens on the rail, a hand that points, a hand over the eyes, or nothing. */
  arms: 'lens' | 'points' | 'shades' | 'rests'
  /** Which hand, 1 for the left. */
  side?: 1 | -1
}

/** Somebody who sits, their seat at y = 0, looking to +z. Nobody in particular. */
export function friend(clay: Clay, { shirt, trousers, hat, band, skin, hair, look, lift, arms, side = 1 }: Friend) {
  const shade = mixed(shirt, '#3a2f2a', 0.35).getStyle()
  const body = look * 0.35 // shoulders follow a little
  clay.within(stand([0, 0, 0], body), () => {
    clay.tube('canvas', [[0, -0.02, -0.02, 0.17, 0.13], [0, 0.1, -0.03, 0.175, 0.125], [0, 0.28, -0.03, 0.165, 0.115], [0, 0.42, -0.02, 0.2, 0.12], [0, 0.5, -0.02, 0.17, 0.095], [0, 0.545, -0.01, 0.07, 0.065]], (along, round) => mixed(shirt, shade, Math.max(0, Math.cos(round * 6.283)) * 0.5 + (1 - along) * 0.2), 12, 14, [0, 0, 1])
    clay.tube('plain', [[0, 0.5, -0.015, 0.058], [0, 0.6, 0, 0.052]], skin, 8, 2, [0, 0, 1])
    // a collar
    clay.tube('canvas', [[-0.075, 0.545, -0.02, 0.016], [0, 0.56, -0.075, 0.02], [0.075, 0.545, -0.02, 0.016], [0.02, 0.49, 0.085, 0.014]], shirt, 6, 9)
    const arm = (s: number, elbow: Three, hand: Three) => {
      const shoulder: Station = [0.185 * s, 0.46, -0.02, 0.066]
      const [ex, ey, ez] = elbow
      const [hx, hy, hz] = hand
      const cuff: Station = [ex + (hx - ex) * 0.45, ey + (hy - ey) * 0.45, ez + (hz - ez) * 0.45, 0.046]
      clay.tube('canvas', [shoulder, [(0.2 * s + ex) / 2, (0.44 + ey) / 2, (ez - 0.02) / 2, 0.056], [ex, ey, ez, 0.05], cuff], shirt, 8, 9)
      clay.tube('plain', [[cuff[0], cuff[1], cuff[2], 0.036], [hx, hy, hz, 0.027]], skin, 7, 3)
      clay.ball('plain', [hx, hy, hz], [0.036, 0.034, 0.045], skin, 7)
    }
    if (arms === 'lens') { arm(1, [0.3, 0.3, 0.2], [0.13, 0.55, 0.42]); arm(-1, [-0.27, 0.3, 0.14], [-0.05, 0.6, 0.18]) }
    else if (arms === 'points') {
      arm(side, [0.36 * side, 0.55, 0.2], [0.46 * side, 0.72, 0.46])
      clay.tube('plain', [[0.47 * side, 0.73, 0.49, 0.011], [0.5 * side, 0.78, 0.58, 0.008]], skin, 5, 2)
      arm(-side, [-0.29 * side, 0.2, 0.08], [-0.2 * side, 0.16, 0.32])
    } else if (arms === 'shades') { arm(side, [0.36 * side, 0.46, 0.14], [0.13 * side, 0.76, 0.13]); arm(-side, [-0.29 * side, 0.2, 0.06], [-0.18 * side, 0.15, 0.3]) } else for (const s of [-1, 1]) arm(s, [0.28 * s, 0.2, 0.06], [0.15 * s, 0.15, 0.33])
  })
  for (const s of [-1, 1]) clay.tube('canvas', [[0.09 * s, 0.03, 0, 0.088], [0.12 * s, 0.07, 0.26, 0.078], [0.13 * s, 0.04, 0.45, 0.066], [0.13 * s, -0.3, 0.5, 0.05]], trousers, 8, 9, [0, 0, 1])
  clay.within(stand([0, 0.6, 0.005], look, 1, -lift), () => {
    clay.ball('plain', [0, 0.095, 0.012], [0.077, 0.105, 0.092], skin, 14)
    clay.ball('plain', [0, 0.09, 0.1], [0.012, 0.018, 0.016], skin, 6)
    clay.ball('plain', [0, 0.1, -0.018], [0.086, 0.108, 0.092], hair, 12)
    for (const s of [-1, 1]) {
      clay.ball('plain', [0.03 * s, 0.108, 0.089], [0.0105, 0.007, 0.006], '#241a16', 6)
      clay.ball('plain', [0.078 * s, 0.09, 0.01], [0.012, 0.026, 0.018], skin, 6)
    }
    clay.ball('plain', [0, 0.045, 0.088], [0.022, 0.005, 0.008], '#8d4f45', 6)
    // a broad hat, its brim a little lower before and behind
    clay.skin('canvas', 18, 3, (p, q, out) => {
      const [a, r] = [p * 6.283, 0.07 + q * 0.125]
      return out.set(Math.sin(a) * r, 0.158 + 0.012 * q * Math.cos(a * 2) * -1 + 0.014 * q, Math.cos(a) * r * 1.08)
    }, hat, [1, 0.12], true)
    clay.turned('canvas', [0, 0], [[0.1, 0.155], [0.098, 0.185]], band, 14)
    clay.turned('canvas', [0, 0], [[0.098, 0.185], [0.088, 0.235], [0.062, 0.262], [0, 0.262]], hat, 14)
  })
}

const [OCHRE, LINEN, STONE, SAGE, PLUM, ROSE] = ['#c29a5a', '#ddd2bb', '#a99d8a', '#8b957a', '#74465c', '#b57f78']
/** Six friends. Who sits where, and what each does, is settled by the car. */
export const FRIENDS: Omit<Friend, 'look' | 'lift'>[] = [
  { shirt: SAGE, trousers: '#6b6250', hat: '#a98f66', band: '#4b382c', skin: '#a9704c', hair: '#1d1512', arms: 'rests' },
  { shirt: LINEN, trousers: '#8a7c64', hat: '#cdb98f', band: PLUM, skin: '#d5a078', hair: '#6d4a2e', arms: 'shades' },
  { shirt: STONE, trousers: '#5d5648', hat: '#8c7a58', band: '#3c2f26', skin: '#8a5a3c', hair: '#120d0b', arms: 'lens' },
  { shirt: PLUM, trousers: '#94866c', hat: '#d8c8a2', band: '#8a5a3c', skin: '#dcaa86', hair: '#a3743c', arms: 'rests' },
  { shirt: ROSE, trousers: '#a2957c', hat: '#c6ae7e', band: '#5b4a5e', skin: '#c08a62', hair: '#33211a', arms: 'points' },
  { shirt: OCHRE, trousers: '#6f6654', hat: '#b6a47c', band: '#4b382c', skin: '#e0b392', hair: '#8d867c', arms: 'rests' },
]
