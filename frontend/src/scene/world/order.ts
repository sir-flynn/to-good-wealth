import type { Destination } from '../../world'

/** The list in the order somebody looks for things: their own dream, then by name. */
export const inOrder = <Place extends { id: string; name: string }>(places: readonly Place[], mine: string | undefined) =>
  places.toSorted((a, b) => Number(b.id === mine) - Number(a.id === mine) || a.name.localeCompare(b.name, 'en', { numeric: true }))

/** A place is only made ready ahead of time when it is all but certain to be the one: their own dream, or the only one there is. */
export const likely = (destinations: readonly Destination[], mine: string | undefined) =>
  (destinations.length === 1 ? destinations[0] : destinations.find(({ id }) => id === mine))?.id
