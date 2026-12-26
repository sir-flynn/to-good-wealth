import type { GameState } from '../../net/protocol'

export interface Seen { state: GameState | null; live: boolean }

/**
 * Decides which pairs of states are a live step. The first state after joining, reconnecting or returning to the tab only
 * sets the scene, so old events are never replayed.
 */
export class Follower {
  private last: GameState | null = null
  private stale: GameState | null = null

  /** The state to compare with, or null when there is nothing to announce. */
  next({ state, live }: Seen): GameState | null {
    if (!live || !state) {
      this.stale = state
      this.last = null
      return null
    }
    if (state === this.last || state === this.stale) return null
    const before = this.last
    this.last = state
    this.stale = null
    return before?.code === state.code ? before : null
  }

  /** Accept the state on show as current without announcing it. */
  adopt(state: GameState | null) {
    this.last = state
    this.stale = null
  }
}
