import { smooth } from '../../kit/noise'
import { Clay, mixed, noise, stand, type Station, tone } from './Clay'
import { backOf } from './deadwood'
import type { Grove } from './grove'
import { ELK } from './measures'

const [HIDE, MANE, RUMP, HORN] = ['#a07c55', '#54402f', '#c9ab80', '#b09a78']

/** A Roosevelt elk, a bull, as high at the shoulder as a child's head. He stands still with his head turned, and looks. */
function elk({ floor, share, work: { to } }: Grove) {
  const body = new Clay(share.solid)
  body.coat = [0, 3]
  const [u, v] = ELK.at
  body.within(stand([u, floor(u, v), v], Math.PI - ELK.way * Math.PI / 180, 1), () => {
    // rump, belly, shoulders and the shaggy neck are one, and his coat grows dark along it
    body.tube([[0, 1.2, -1, 0.1], [0, 1.2, -0.9, 0.24], [0, 1.17, -0.6, 0.33], [0, 1.1, -0.15, 0.345], [0, 1.1, 0.3, 0.355], [0, 1.2, 0.62, 0.325], [0, 1.38, 0.86, 0.25], [0.03, 1.62, 1, 0.175], [0.07, 1.82, 1.08, 0.115]],
      (along, round, { x, y, z }) => (along < 0.07 ? tone(RUMP) : mixed(HIDE, MANE, smooth(0.5, 0.72, along + (noise(x * 9 + z * 4, y * 7) - 0.5) * 0.2) + 0.6 * smooth(0.45, 0.1, Math.sin(round * Math.PI)))), 18, 40)
    body.within(stand([0.08, 1.86, 1.1], 0.75), () => {
      body.tube([[0, 0.02, -0.13, 0.08], [0, 0.035, 0, 0.108], [0, -0.005, 0.13, 0.086], [0, -0.06, 0.27, 0.06], [0, -0.085, 0.37, 0.05], [0, -0.09, 0.4, 0.03]], (along) => mixed('#5a4230', '#35261c', along * 1.4 - 0.3), 12, 14)
      for (const side of [-1, 1]) {
        body.ball([side * 0.085, 0.05, 0.07], [0.018, 0.02, 0.022], '#0d0a08', 7)
        body.within(stand([side * 0.1, 0.1, -0.07], side * 1.1, 1, -0.35), () => body.tube([[0, 0, 0, 0.02], [0, 0.02, 0.1, 0.045], [0, 0.03, 0.22, 0.008]], HIDE, 7, 7))
        // the beam sweeps up and back, with six points
        const beam: Station[] = [[side * 0.05, 0.12, -0.02, 0.032], [side * 0.22, 0.34, -0.16, 0.029], [side * 0.42, 0.68, -0.34, 0.026], [side * 0.47, 1.02, -0.42, 0.021], [side * 0.36, 1.32, -0.5, 0.007]]
        const horn = body.tube(beam, HORN, 7, 18)
        for (const [t, long, rise] of [[0.05, 0.34, 0.12], [0.14, 0.34, 0.16], [0.36, 0.3, 0.2], [0.6, 0.36, 0.28], [0.8, 0.22, 0.2]]) {
          const { x, y, z } = horn.at(t, 0.5, -0.02)
          body.tube([[x, y, z, 0.018], [x + side * 0.03, y + rise * 0.3, z + long * 0.6, 0.014], [x + side * 0.02, y + rise, z + long, 0.004]], HORN, 5, 6)
        }
      }
    })
    for (const side of [-1, 1]) {
      body.tube([[side * 0.15, 1.1, 0.58, 0.15], [side * 0.15, 0.82, 0.56, 0.088], [side * 0.145, 0.5, 0.58, 0.052], [side * 0.145, 0.28, 0.56, 0.034], [side * 0.145, 0.08, 0.57, 0.04], [side * 0.145, 0, 0.6, 0.046]], (along) => mixed('#5a4029', MANE, along * 2), 9, 15)
      body.tube([[side * 0.16, 1.14, -0.68, 0.2], [side * 0.17, 0.84, -0.62, 0.125], [side * 0.16, 0.58, -0.8, 0.055], [side * 0.155, 0.3, -0.76, 0.036], [side * 0.155, 0.08, -0.74, 0.04], [side * 0.155, 0, -0.71, 0.046]], (along) => mixed(HIDE, MANE, along * 2.4 - 0.2), 9, 15)
    }
  })
  body.raise(to, 'elk')
}

/** On the old log: a wren with its tail up, and a banana slug as long as a hand. */
function small(grove: Grove) {
  const body = new Clay(1)
  const { share, work: { to } } = grove
  if (!share.fine) return
  const [a, b, c] = backOf(grove, 5.2)
  body.within(stand([a, b + 0.07, c], 2.4), () => {
    body.tube([[0, 0.045, -0.035, 0.016], [0, 0.05, 0, 0.028], [0, 0.07, 0.03, 0.021], [0, 0.082, 0.048, 0.016], [0, 0.082, 0.062, 0.006], [0, 0.082, 0.078, 0.002]], (along) => mixed('#4a3020', '#8a6646', along * 0.7), 8, 14)
    body.tube([[0, 0.05, -0.03, 0.01], [0, 0.09, -0.05, 0.009], [0, 0.11, -0.053, 0.003]], '#3c2719', 5, 4)
    for (const side of [-1, 1]) body.tube([[side * 0.01, 0.035, 0, 0.003], [side * 0.012, 0, 0.005, 0.003]], '#6b4f3a', 4, 1)
  })
  const [u, y, v] = backOf(grove, 7.4)
  body.within(stand([u, y + 0.05, v], 0.9), () => {
    body.tube([[0, 0.008, -0.09, 0.004], [0, 0.014, -0.05, 0.014], [0.006, 0.016, 0, 0.018], [0.01, 0.016, 0.05, 0.015], [0.008, 0.016, 0.085, 0.01]], (along) => mixed('#a99a2c', '#6d6a24', along > 0.55 ? 0.6 : 0.1), 9, 14)
    for (const side of [-1, 1]) body.tube([[0.008 + side * 0.005, 0.02, 0.082, 0.002], [0.008 + side * 0.012, 0.038, 0.1, 0.0015]], '#7d7628', 4, 1)
  })
  body.raise(to, 'wren and slug')
}

export function creatures(grove: Grove) {
  elk(grove)
  small(grove)
}
