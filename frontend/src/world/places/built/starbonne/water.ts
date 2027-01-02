import { shapeOf, values } from '../../kit/shape'
import type { Point } from '../../kit/building/Faces'
import type { Work } from '../kind'
import type { Baker } from './bake'
import { put } from './house'
import { BASIN, POOL } from './measures'

/** The pool, level with the paving, whose far edge has no rim: its water runs down a dark wall into a basin below. And somebody swims in it. */
export function pool({ to, detail }: Work, { k }: Baker) {
  const [[l, r], [near, far]] = [POOL.u, POOL.v]
  const [y, low] = [-0.03, BASIN.y]
  const sheet = (name: string, finish: string, [a, b, c, d]: readonly [Point, Point, Point, Point], n: Point, metres: readonly number[] = []) =>
    to.add(shapeOf({ position: values([a, b, c, a, c, d].flat(), 3), normal: values(Array(6).fill(n).flat(), 3), ...(metres.length && { metres: values(metres, 2) }) }), { name, frame: 'building', finish, receives: true })
  sheet('own pool', 'swim', [[l, y, far], [r, y, far], [r, y, near], [l, y, near]], [0, 1, 0])
  sheet('own basin', 'swim', [[l, low, BASIN.v[1]], [r, low, BASIN.v[1]], [r, low, far], [l, low, far]], [0, 1, 0])
  sheet('own spill', 'spill', [[l, low - 0.1, far + 0.03], [r, low - 0.1, far + 0.03], [r, y, far], [l, y, far]], [0, 0.02, 1], [l, low - 0.1, r, low - 0.1, r, y, l, low - 0.1, r, y, l, y])

  k.group = 'own pool sides'
  const [STONE, DARK] = ['#d8cfbf', '#3c4244']
  // a strip of dark tiles shows between the paving and the water
  put(k, 'tiles', [l, r], [-0.4, 0], [near - 0.02, near + 0.03], DARK)
  // the ends, whose coping is as high as the terrace, and the walls below them down to the basin
  for (const [u0, u1] of [[l - 0.4, l], [r, r + 0.5]] as const) {
    put(k, 'slabs', [u0, u1], [-0.1, 0], [near, far], STONE)
    put(k, 'tiles', [u0, u1], [low - 1, -0.1], [near, far], DARK, 'bt')
  }
  // the rim of the basin is a low seat of stone
  put(k, 'slabs', [l - 0.4, r + 0.5], [low - 0.06, low + 0.12], [BASIN.v[1], BASIN.v[1] + 0.45], STONE)
  put(k, 'stone', [l - 0.4, r + 0.5], [low - 1.2, low - 0.06], [BASIN.v[1] + 0.02, BASIN.v[1] + 0.43], '#b99a78', 'bt')
  for (const [u0, u1] of [[l - 0.4, l], [r, r + 0.5]] as const) put(k, 'slabs', [u0, u1], [low - 0.3, low + 0.12], [far, BASIN.v[1] + 0.02], STONE)

  // the swimmer, half way along, on the way to the left: a head, a back, and one arm over the water
  k.group = 'own swimmer'
  const [u, v, SKIN] = [2.2, 6, '#b98563']
  const ball = (a: number, b: number, c: number, ru: number, ry: number, rv: number, colour: string) => {
    const [n, m] = detail.mouldings ? [12, 7] : [8, 4]
    const at = (i: number, j: number): Point => {
      const [s, t] = [i / n * Math.PI * 2, j / m * Math.PI]
      return [a - Math.sin(t) * Math.cos(s) * ru, b - Math.cos(t) * ry, c + Math.sin(t) * Math.sin(s) * rv]
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      const corners = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)] as const
      if (!j) k.tri('cloth', corners[0], corners[2], corners[3], colour)
      else if (j === m - 1) k.tri('cloth', corners[0], corners[1], corners[2], colour)
      else k.quad('cloth', ...corners, colour)
    }
  }
  ball(u - 0.02, 0.06, v, 0.13, 0.12, 0.1, SKIN)
  ball(u + 0.03, 0.09, v, 0.13, 0.12, 0.11, '#3a2a20')
  ball(u + 0.55, -0.03, v, 0.5, 0.1, 0.2, SKIN)
  ball(u - 0.02, 0.16, v - 0.3, 0.26, 0.05, 0.05, SKIN)
  ball(u - 0.4, 0.06, v - 0.28, 0.24, 0.04, 0.045, SKIN)
}
