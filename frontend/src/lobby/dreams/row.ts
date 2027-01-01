import type { Dream, DreamId } from '../../net/protocol'

/** One of each kind of life, for the row that is always in view. */
const A_TASTE: readonly DreamId[] = ['grandvenor-house', 'city-farm', 'stadium-box', 'lake-cabin', 'invisible-house', 'aqualot', 'film-festival', 'starbonne']

/** A few of the dreams: first those that the others have chosen, and always the player's own, which takes the last place if it would not be there. So choosing one of them moves nothing. */
export function rowOf(dreams: readonly Dream[], chosen: DreamId, others: readonly DreamId[], room: number): Dream[] {
  const order = [...new Set([...others, ...A_TASTE, ...dreams.map(({ id }) => id)])]
  const found = order.flatMap((id) => dreams.find((dream) => dream.id === id) ?? [])
  const row = found.slice(0, room)
  const own = found.find(({ id }) => id === chosen)
  return !own || row.includes(own) ? row : [...row.slice(0, -1), own]
}
