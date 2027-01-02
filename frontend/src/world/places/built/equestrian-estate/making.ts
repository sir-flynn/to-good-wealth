import { smooth } from '../../kit/noise'
import { flat, rect } from '../curves'
import type { Made } from '../kind'
import { arena } from './arena'
import { CHURCH, far } from './far'
import { flowerings } from './flowers'
import { grounds, paintGrounds } from './grounds'
import { horsebox } from './horsebox'
import { life } from './life'
import { ARENA, BACK, FRONT, LEFT, MIDDLE, RIGHT, STONE, TURN } from './measures'
import { stables } from './stables'
import { tower } from './tower'

/** Metres from a spot to a box on the plan. */
const apart = (u: number, v: number, u0: number, v0: number, u1: number, v1: number) => Math.hypot(Math.max(u0 - u, 0, u - u1), Math.max(v0 - v, 0, v - v1))
/** The arena lies at most this much under the yard. */
const STEP = 0.5

/** A stable yard of honey-coloured stone with its clock tower, its arena and its fields. */
export const made: Made = {
  turn: TURN,
  clears: [{ ring: flat(rect(-82, -92, 100, 98)) }, { at: [0, 40], within: 75 }, { at: [0, 0], within: 175, of: ['trees'] }, { at: CHURCH, within: 24 }],
  finer: { step: 3, reach: 63 },
  /** The yard and the arena lie level, and the land falls away round them as it did. */
  ground(u, v, given, was) {
    const sand = Math.min(0, Math.max(-STEP, was(...MIDDLE)))
    const y = sand + (given - sand) * smooth(4.3, 15, apart(u, v, ARENA.left, ARENA.back, ARENA.right, ARENA.front))
    return y * smooth(2.2, 4.3, apart(u, v, LEFT, BACK, RIGHT, FRONT + 0.5))
  },
  look: {
    land: { base: ['#7c8a48', 0.5], kinds: { field: ['#929a58', 0.75], wood: ['#3c4a28', 0.7], scrub: ['#6a7a3e', 0.6], heath: ['#8f744f', 0.8], rough: ['#a39a5c', 0.7] } },
    town: { walls: [STONE, '#bda173', '#cfb482'], roofs: ['#7d745e', '#857a60', '#6f6955'], pitched: 1, chimneys: true },
    trees: [{ kind: 'broad', share: 0.94 }, { kind: 'birch', share: 0.06, high: [7, 15] }],
  },
  near: { x: -126, z: -113, span: 240 },
  build(work) {
    stables(work)
    tower(work)
    arena(work)
    horsebox(work)
    grounds(work)
    flowerings(work)
    life(work)
    far(work)
  },
  paint: paintGrounds,
}
