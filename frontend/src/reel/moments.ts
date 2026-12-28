import type { GameState } from '../net/protocol'
import file from './moments.json'

export type MomentName = keyof typeof file.moments

/** You, as the engine knows you in every moment. */
export const YOU = 'you'

const { base, moments } = file as unknown as { base: GameState; moments: Record<MomentName, Partial<GameState>> }

/** A state of the game that the rules really reach. The Go test in backend/internal/game/reel_test.go writes them. */
export const momentOf = (name: MomentName): GameState => ({ ...base, ...moments[name] })
