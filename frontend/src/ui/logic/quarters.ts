import type { GameState, Quarter, QuarterId } from '../../net/protocol'

/** One of the four, by its number. There are none in the lobby, nor while a table plays on after the end. */
export const quarterCalled = ({ quarters = [] }: Pick<GameState, 'quarters'>, id: QuarterId | undefined): Quarter | undefined => quarters.find((quarter) => quarter.id === id)
