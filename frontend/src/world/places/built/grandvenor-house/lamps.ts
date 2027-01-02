import { PlaneGeometry } from 'three'
import type { Point } from '../../kit/building/Faces'
import { fromGeometry, shapeOf, values } from '../../kit/shape'
import type { Work } from '../kind'
import { limb } from './draw'
import { IRON } from './measures'

/** A light that is seen from far off: where it burns, and how far it falls on the ground, if it does. */
export interface Light { at: Point; reach?: number }

/** A small lantern of six panes that hangs from an iron arm on a wall; `side` is the way it stands out, along v. */
export function wallLantern({ k }: Work, u: number, y: number, wall: number, side: 1 | -1): Light {
  const v = wall + side * 0.25
  const sides = 6
  k.lathe('glow', u, v, [[0.05, y - 0.1], [0.078, y + 0.1]], '#f7c277', sides)
  k.lathe('iron', u, v, [[0, y - 0.19], [0.02, y - 0.16], [0.045, y - 0.125], [0.066, y - 0.115], [0.066, y - 0.095]], IRON, sides)
  k.lathe('iron', u, v, [[0.075, y + 0.09], [0.115, y + 0.1], [0.115, y + 0.118], [0.056, y + 0.18], [0.05, y + 0.205], [0.022, y + 0.225], [0.016, y + 0.27], [0, y + 0.285]], IRON, sides)
  for (let i = 0; i < sides; i++) {
    const t = i / sides * Math.PI * 2
    limb(k, 'iron', [u + Math.sin(t) * 0.054, y - 0.1, v + Math.cos(t) * 0.054], [u + Math.sin(t) * 0.082, y + 0.1, v + Math.cos(t) * 0.082], 0.006, 0.006, IRON, 3)
  }
  // the arm: out from a plate, over, and down to the ring
  k.box('iron', [u - 0.045, y + 0.06, Math.min(wall, wall + side * 0.02)], [u + 0.045, y + 0.36, Math.max(wall, wall + side * 0.02)], IRON, '')
  const arm = Array.from({ length: 6 }, (_, i): Point => {
    const t = i / 5
    return [u, y + 0.27 + Math.sin(t * Math.PI) * 0.1, wall + side * 0.25 * t]
  })
  for (let i = 0; i < 5; i++) limb(k, 'iron', arm[i], arm[i + 1], 0.011, 0.011, IRON, 4)
  return { at: [u, y, v], reach: 4.6 }
}

/** The soft glow about every light, and what falls of it on the ground, all of them together. */
export function shine({ to, at }: Work, lights: readonly Light[]) {
  to.crowd(to.shape('glow', () => fromGeometry(new PlaneGeometry(2, 2), ['position'])), lights.map(({ at: spot }) => ({ at: spot })), { name: 'lamp glow', frame: 'building', finish: 'halo' })
  const [position, across]: number[][] = [[], []]
  for (const { at: [u, , v], reach = 0 } of lights) if (reach) for (const [a, b] of [[-1, -1], [-1, 1], [1, 1], [-1, -1], [1, 1], [1, -1]]) {
    const [p, q] = [u + a * reach, v + b * reach]
    position.push(p, Math.max(at(p, q), at(u, v)) + 0.1, q)
    across.push(a, b)
  }
  to.add(shapeOf({ position: values(position, 3), across: values(across, 2) }), { name: 'lamp light', frame: 'building', finish: 'lampLight' })
}
