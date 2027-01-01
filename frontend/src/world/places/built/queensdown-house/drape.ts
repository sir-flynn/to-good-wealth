import { Color } from 'three'
import { shapeOf, values } from '../../kit/shape'
import type { Work } from '../kind'

export interface Laid { u: number; v: number; /** How far it has given way to what lies under it, 1 for whole. */ there?: number; metres?: readonly [number, number]; lift?: number }

/** A cloth of ground laid over the land, so many steps one way and the other: lawn, sand, gravel, turf. Its first side runs along u and its second towards the lawn, or it lies face down. */
export function drape({ to, at }: Pick<Work, 'to' | 'at'>, name: string, finish: string, [across, along]: readonly [number, number], spot: (s: number, t: number) => Laid, colour = '#ffffff', lift = 0.05, every = 3) {
  const [position, metres, color, normal]: number[][] = [[], [], [], []]
  const { r, g, b } = new Color(colour)
  for (let j = 0; j <= along; j++) for (let i = 0; i <= across; i++) {
    const { u, v, there = 1, metres: m = [u, v], lift: own = lift } = spot(i / across, j / along)
    // over a brow the cloth, which is flat from point to point, would dip under the land
    const brow = Math.max(0, at(u, v) - (at(u - every / 2, v) + at(u + every / 2, v) + at(u, v - every / 2) + at(u, v + every / 2)) / 4)
    position.push(u, at(u, v) + own + brow, v)
    metres.push(...m)
    color.push(r, g, b, there)
    const D = 1.5
    const [x, z] = [at(u - D, v) - at(u + D, v), at(u, v - D) - at(u, v + D)]
    const long = Math.hypot(x, 2 * D, z)
    normal.push(x / long, 2 * D / long, z / long)
  }
  const index: number[] = []
  for (let j = 0; j < along; j++) for (let i = 0; i < across; i++) {
    const n = j * (across + 1) + i
    index.push(n, n + across + 1, n + 1, n + 1, n + across + 1, n + across + 2)
  }
  to.add(shapeOf({ position: values(position, 3), normal: values(normal, 3), metres: values(metres, 2), color: values(color, 4) }, index), { name, frame: 'building', finish, receives: true })
}
