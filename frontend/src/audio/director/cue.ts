import type { GameState, PieceId, Player } from '../../net/protocol'

export interface Cue {
  id: string // from audio/spec.json
  at: number // ms from now
  gain?: number
  rate?: number
}

export type Motion = 'drive' | 'glide' | 'fly' | 'hop'

/** Two successive states and who is listening. */
export interface Change {
  before: GameState
  after: GameState
  myId: string | null
  motionOf(piece: PieceId): Motion
  calm: boolean // reduced motion: pieces do not travel, so nothing waits for them
}

export const find = (state: GameState, id: string | null): Player | undefined =>
  state.players.find((player) => player.id === id)

/** Other players' events are heard, but further away. */
export const nearness = (playerId: string, myId: string | null) => (playerId === myId ? 1 : 0.5)
