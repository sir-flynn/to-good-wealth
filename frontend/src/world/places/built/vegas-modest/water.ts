import type { Point } from '../../kit/building/Faces'
import { shapeOf, values } from '../../kit/shape'
import type { Work } from '../kind'
import type { Baker } from './bake'
import { DARK, PALE, put } from './house'
import { PAD, PADS, POOL } from './measures'

const RIM = 0.2

/** The pool, a metre over the sand: a dark box in a rim of bronze, whose water runs in under the band and over its front edge into a slot. */
export function pool({ to, detail }: Work, { k }: Baker) {
  const { u: [l, r], v: [back, front], y } = POOL
  const sheet = (name: string, finish: string, [a, b, c, d]: readonly [Point, Point, Point, Point], n: Point, metres: readonly number[] = []) =>
    to.add(shapeOf({ position: values([a, b, c, a, c, d].flat(), 3), normal: values(Array(6).fill(n).flat(), 3), ...(metres.length && { metres: values(metres, 2) }) }), { name, frame: 'building', finish, receives: true })
  sheet('own pool', detail.mirror ? 'water' : 'still', [[l, y, front], [r, y, front], [r, y, back], [l, y, back]], [0, 1, 0])
  sheet('own spill', 'spill', [[l, -0.1, front + 0.03], [r, -0.1, front + 0.03], [r, y, front], [l, y, front]], [0, 0.03, 1], [l, 0, r, 0, r, 1, l, 0, r, 1, l, 1])
  k.group = 'own pool sides'
  for (const u of [[l - RIM, l], [r, r + RIM]] as const) put(k, 'bronze', u, [-0.3, y + 0.03], [back, front + 0.06], '#4a3c30', 'b')
  put(k, 'bronze', [l, r], [0.5, y + 0.02], [back - 0.02, back + 0.05], DARK, 'b')
  // the slot that takes the water in, between two strips of stone
  put(k, 'concrete', [l - 0.4, r + 0.4], [-0.3, 0.04], [front + 0.06, front + 0.12], '#4f4942', 'b')
  k.quad('cobbles', [l - 0.2, 0.05, front + 0.42], [r + 0.2, 0.05, front + 0.42], [r + 0.2, 0.05, front + 0.1], [l - 0.2, 0.05, front + 0.1], '#2b2a2a')
  put(k, 'slabs', [l - 0.4, r + 0.4], [-0.3, 0.1], [front + 0.42, front + 0.62], PALE, 'b')
  for (const [u, v] of PADS) put(k, 'slabs', [u, u + PAD.wide], [y - 0.02, y + 0.05], [v, v + PAD.long], '#d6cbb8') // the pads that one crosses it on
}
