import type { Vector3 } from 'three'
import type { How } from '../changes'
import type { PublicHolding } from '../publicTown'
import type { Rise } from './rise'

/** A piece of ground on the board, in the board's units. `turn` is the yaw that turns something facing +z to face the way its front does. */
export interface Ground { at: Vector3; turn: number }
/** The middle of a block's front at the height of its ground, how far it goes back and to the sides, and the top of the highest thing on it. */
export interface Block extends Ground { wide: number; deep: number; high: number }
/** The middle of an island at the height of the water, and how far it reaches from there. */
export interface Island extends Ground { reach: number; high: number }

/** What stands on one block, while it is on its way in or out. */
export interface Piece {
  /**
   * Whether it can be seen to come or go. What comes waits until the town has been drawn as it is now, with this kept out of sight; what
   * leaves is held back from that, as it was.
   */
  ready(): boolean
  /** `warm` is how much of the beacon's light falls on it, 0 to 1. */
  show(rise: Rise, warm?: number): void
  /** Lets the town be drawn as it is again. Always called, and harmless twice. */
  release(): void
}

/** All that the beacon and the camera need from whatever draws the towns on the board. */
export interface Grounds {
  /** Null when this player has no town here, or none yet. */
  island(playerId: string): Island | null
  block(playerId: string, block: number): Block | null
  /** To be asked for as soon as the news comes, before the town is drawn anew. `after` is what stands on the block in the end. */
  piece(playerId: string, block: number, how: How, after: readonly PublicHolding[]): Piece | null
  /** The height of whatever stands in this player's town at a point of the board, for a camera that must not end up inside it. It is asked very often. */
  over?(playerId: string): (x: number, z: number) => number
}

/** The towns, once they are drawn. While there are none, everything is celebrated on the board as before. */
export const grounds: { current: Grounds | null } = { current: null }
