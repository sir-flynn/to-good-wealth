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

/** The places in `TOWN_PLACES` from the nearest to the board, on the right, round to the one behind the player on the left. */
const ROUND = [5, 4, 3, 2, 1, 0]
/** So much of an island is as good as all of it, and then the nearer of two is seen better. */
const PLENTY = 0.8

/**
 * Which places a table has, the best first and then round the arc from there. `clear` is how much of each can be seen, as `clearIn` has it. A small table
 * has those that are seen best.
 */
export function placesFor(streets: number, clear: readonly number[]): number[] {
  const worth = (place: number) => (clear[place] >= PLENTY ? 2 - ROUND.indexOf(place) / 10 : clear[place])
  const best = [...ROUND].sort((a, b) => worth(b) - worth(a)).slice(0, streets)
  const round = ROUND.filter((place) => best.includes(place))
  const first = round.indexOf(best[0])
  return [...round.slice(first), ...round.slice(0, first)]
}

/**
 * Which of a table's places the town on a street has. A player has the first, and the rest follow in the order of play, as round a real table.
 * Somebody who only watches has them in the order of the streets.
 */
export function placeOf(street: number, residents: readonly Resident[], myId: string | null, places: readonly number[]): number {
  const mine = residents.find(({ id }) => id === myId)?.street ?? 0
  return places[(street - mine + places.length) % places.length]
}

/** How many streets were dealt. A page that was opened after somebody left cannot tell from who is here. */
export const streetsOf = ({ streets }: Pick<GameState, 'streets'>, residents: readonly Resident[]) => streets ?? Math.max(...residents.map(({ street }) => street)) + 1
