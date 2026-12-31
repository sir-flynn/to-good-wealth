import type { GameState, Mine } from '../../net/protocol'

/** Whether everybody is being asked where their last money stands. */
export const isLastQuestion = ({ phase, card }: Pick<GameState, 'phase' | 'card'>): boolean => phase === 'card' && card?.kind === 'backing'

/** Whether this player still has to say. */
export const stillToSay = (state: GameState, myId: string, mine?: Mine | null): boolean => isLastQuestion(state) && state.waiting.includes(myId) && !mine?.backing?.quarter
