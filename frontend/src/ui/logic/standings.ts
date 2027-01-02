import type { GameState, Score } from '../../net/protocol'

export const scoreOf = (state: GameState, id: string): Score | undefined => state.scores?.find(({ playerId }) => playerId === id)
