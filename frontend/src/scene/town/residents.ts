import type { GameState, PieceId } from '../../net/protocol'
import { type PublicTown, publicTown } from './publicTown'

/** Somebody who has a town, and all that it is drawn from. */
export interface Resident {
  id: string
  /** From 0 to 5, in the order of play. */
  street: number
  colour: string
  piece: PieceId
  town: PublicTown
}

/** Everybody who has a town, in the order of play. Somebody who has left is no longer in the state, so theirs stays as it was last seen. */
export function residentsOf({ players }: Pick<GameState, 'players'>, before: readonly Resident[] = []): Resident[] {
  const here = players.flatMap((player): Resident[] => {
    const { id, street, colour, piece } = player
    return street === undefined ? [] : [{ id, street, colour, piece, town: publicTown(player) }]
  })
  const gone = before.filter(({ id }) => !here.some((resident) => resident.id === id))
  return [...here, ...gone].sort((a, b) => a.street - b.street)
}

/**
 * The places in `TOWN_PLACES` in the order they are given out. The two at the ends of the arc are the nearest to the board, and of those the one on
 * the right is in the picture while the game is played, where the first is out of it even when the whole bay is meant to show. A small table has the
 * places that are seen best.
 */
const ORDER = [5, 4, 3, 2, 1, 0]

/**
 * Which place the town on a street has. A player has the nearest, and the rest follow in the order of play, as round a real table. Somebody who only
 * watches has them in the order of the streets.
 */
export function placeOf(street: number, residents: readonly Resident[], myId: string | null): number {
  const sides = Math.max(...residents.map((resident) => resident.street)) + 1
  const mine = residents.find(({ id }) => id === myId)?.street ?? 0
  return ORDER[(street - mine + sides) % sides]
}
