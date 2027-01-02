import type { GameState, Mine, Player } from '../../../net/protocol'
import { isCrowded } from '../decisions'
import type { Piece } from './homes'

/** Whether what lies by the dice has enough to read or to settle to need a wider card. */
export const isFull = ({ state, me, mine }: { state: GameState; me: Player; mine: Mine | null }, pieces: Pick<Piece, 'name'>[]) =>
  state.phase === 'roll' && state.turnId === me.id && (Boolean(mine?.hidden?.asking || mine?.honours?.letter || mine?.dinner?.invitation || mine?.dinner?.table) || isCrowded(state, me) || pieces.some(({ name }) => name === 'verdict' || name === 'world'))
