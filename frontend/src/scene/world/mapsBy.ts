// By itself, as the first page says it and has no use for the places that words.ts knows.
import type { Credit } from '../../world/maps/catalogue'

/** Both ask for their names where nobody has to press for them. All the rest is behind it, in the list and the settings. */
export const MAPS_BY = 'Maps © OpenStreetMap, EOX and others'
/** The same for one place, as not every one was drawn with both. Nothing for a land that is all our own. */
export function mapsBy(credits: Pick<Credit, 'wording'>[]): string | null {
  const names = [['OpenStreetMap', /OpenStreetMap/], ['EOX', /\bEOX\b/]].flatMap(([name, says]) => (credits.some(({ wording }) => (says as RegExp).test(wording)) ? [name as string] : []))
  return names.length ? `Maps © ${names.join(', ')} and others` : null
}
