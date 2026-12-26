import { Matrix4 } from 'three'
import type { Finish } from '../../sculpt/finish'
import { prism } from '../../sculpt/prism'
import type { PlanPoint } from '../../sculpt/prism'
import type { Span } from '../../sculpt/box'
import { Sculptor } from '../../sculpt/Sculptor'

const LAY_DOWN = new Matrix4().makeRotationX(-Math.PI / 2)
const QUARTER_TURN = new Matrix4().makeRotationY(Math.PI / 2)

/** Runs an upright outline, given as [across, height], along x or z: gables, roofs and awnings. */
export function extrude(s: Sculptor, outline: readonly PlanPoint[], along: 'x' | 'z', span: Span, finish: Finish, sides = finish): void {
  const part = new Sculptor()
  const across = along === 'x' ? -1 : 1
  prism(part, outline.map(([a, h]): PlanPoint => [a * across, h]), -span[1], -span[0], finish, sides)
  s.append(part, along === 'x' ? QUARTER_TURN.clone().multiply(LAY_DOWN) : LAY_DOWN)
}

/** The outline of a pitched roof of even thickness. */
export function pitched(middle: number, half: number, eaves: number, ridge: number, thickness: number): PlanPoint[] {
  return [
    [middle - half, eaves], [middle, ridge], [middle + half, eaves],
    [middle + half, eaves + thickness], [middle, ridge + thickness], [middle - half, eaves + thickness],
  ]
}
