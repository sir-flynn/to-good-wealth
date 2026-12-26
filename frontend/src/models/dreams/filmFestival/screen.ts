import { Matrix4 } from 'three'
import { finish } from '../../sculpt/finish'
import type { Sculptor } from '../../sculpt/Sculptor'
import { panel } from '../../kit/placing/panel'
import { placer } from '../../kit/placing/placer'
import { oval, upright } from '../../kit/shapes/upright'
import { black } from './finishes'

const nightSky = finish('#5a4c70', 0.6, { glow: 0.12 })
const lowSky = finish('#a8748c', 0.6, { glow: 0.3 })
const horizon = finish('#e0a988', 0.6, { glow: 0.7 })
const sea = finish('#4b4062', 0.5, { glow: 0.08 })
const silhouette = finish('#271c33', 0.8)
const subtitle = finish('#f3e8ee', 0.6, { glow: 1.6 })

/** The big screen on the front of the canopy: one figure at the water's edge, and one line of dialogue. */
export function screen(s: Sculptor, high: boolean): void {
  const at = new Matrix4().setPosition(0.34, 1.13, -0.12)
  const put = placer(s, high ? 0.005 : 0, at)
  put([-0.62, 0.62], [0, 0.62], [0, 0.03], black)
  const face = 0.031
  const [w, y0, y1] = [0.595, 0.025, 0.595]
  panel(s, [-w, w], [0.42, y1], face, nightSky, at)
  panel(s, [-w, w], [0.29, 0.42], face, lowSky, at)
  panel(s, [-w, w], [0.225, 0.29], face, horizon, at)
  panel(s, [-w, w], [y0, 0.225], face, sea, at)
  const segments = high ? 24 : 12
  const sun = oval(0.29, 0.085, 0.085, segments).map(([x, y]) => [x - 0.24, Math.max(y, 0.226)] as const)
  upright(s, sun.filter(([, y], i) => y > 0.226 || sun[(i + 1) % segments][1] > 0.226 || sun[(i + segments - 1) % segments][1] > 0.226), face, face + 0.001, subtitle, at)
  for (let i = 0; i < 4; i++) panel(s, [-0.24 - 0.07 + i * 0.014, -0.24 + 0.07 - i * 0.014], [0.2 - i * 0.022, 0.208 - i * 0.022], face + 0.001, horizon, at)

  // a head and shoulders in close-up, looking out of frame
  const head = [
    [0.02, 0.025], [0.045, 0.12], [0.11, 0.165], [0.175, 0.19], [0.185, 0.235], [0.155, 0.25], [0.135, 0.285], [0.118, 0.292], [0.128, 0.325], [0.13, 0.39],
    [0.16, 0.445], [0.22, 0.47], [0.285, 0.455], [0.32, 0.405], [0.318, 0.33], [0.292, 0.265], [0.295, 0.2], [0.37, 0.165], [0.445, 0.12], [0.475, 0.025],
  ] as const
  upright(s, head, face, face + 0.002, silhouette, at)
  // the subtitle: a single line, broken into words
  let x = -0.35
  for (const word of [0.07, 0.035, 0.1, 0.055, 0.085, 0.03, 0.11]) {
    panel(s, [x, x + word], [0.062, 0.084], face + 0.004, subtitle, at)
    x += word + 0.02
  }
}
