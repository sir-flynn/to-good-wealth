import type { Player } from './protocol'

/** Whether they have bought their dream. It is not the same as being known, which is `fame`: a reputation, for better or worse. */
export const hasDream = ({ dreamTurn }: Pick<Player, 'dreamTurn'>) => Boolean(dreamTurn)
