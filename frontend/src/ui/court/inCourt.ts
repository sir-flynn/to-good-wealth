import type { GameState, Player } from '../../net/protocol'

/** Whether there is anything to read about a case: one to bring, under way or over. */
export const inCourt = ({ suits = [] }: Pick<GameState, 'suits'>, { id, grounds }: Player): boolean => Boolean(grounds?.length) || suits.some(({ fromId, toId }) => fromId === id || toId === id)
