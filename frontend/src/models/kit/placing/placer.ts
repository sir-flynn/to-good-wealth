import { Matrix4 } from 'three'
import { box } from '../../sculpt/box'
import type { BoxOptions, Span } from '../../sculpt/box'
import type { Finish } from '../../sculpt/finish'
import type { Sculptor } from '../../sculpt/Sculptor'

export type Put = (x: Span, y: Span, z: Span, finish: Finish, options?: BoxOptions) => void

/** A box maker with a shared default edge and, for parts built in their own frame, a shared position. */
export function placer(s: Sculptor, bevel: number, matrix?: Matrix4): Put {
  return (x, y, z, finish, options) => box(s, x, y, z, finish, { bevel, matrix, ...options })
}

/** The frame of a wall face: x runs along it, y goes up and +z points out of it. */
export function facing(x: number, z: number, angle: number): Matrix4 {
  return new Matrix4().makeRotationY(angle).setPosition(x, 0, z)
}
