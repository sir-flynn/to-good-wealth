import type { Credit } from '../../world/maps/catalogue'
import { PLACES } from '../places'

/** What a real place asks to have said beside it. */
export const NOT_CONNECTED = 'This game is not connected with or approved by this place.'
/** The same of all of them, beside the credits for the maps. */
export const NONE_CONNECTED = 'This game is not connected with or approved by any of the real places in it.'
export const HOMES_INVENTED = 'Where a dream is a private home, the house is invented, on ground that is only somewhere near or at a spot that we made up. The land and its picture from the air are real, and all that is built on it is made up. At Queensdown House the land is made up too, as far as about two miles off, and so are the city, the sea and the mountains in the distance at Starbonne and Vegas Modest.'

/** Both ask for their names where nobody has to press for them. All the rest is behind it, in the list and the settings. */
export const MAPS_BY = 'Maps © OpenStreetMap, EOX and others'
/** The same for one place, as not every one was drawn with both. Nothing for a land that is all our own. */
export function mapsBy(credits: Pick<Credit, 'wording'>[]): string | null {
  const names = [['OpenStreetMap', /OpenStreetMap/], ['EOX', /\bEOX\b/]].flatMap(([name, says]) => (credits.some(({ wording }) => (says as RegExp).test(wording)) ? [name as string] : []))
  return names.length ? `Maps © ${names.join(', ')} and others` : null
}

const known = new Set(PLACES.map(({ id }) => id))
const says = /\bnot connected with\b/i

/**
 * What a visitor is told of a place, in sentences. Every place that can be landed on is a public one, and is said to have nothing to do with
 * the game, unless its own words say so already. Anywhere else has only its own words.
 */
export function wordsAt({ id, told }: { id: string; told: string }): string[] {
  return known.has(id) && !says.test(told) ? [told, NOT_CONNECTED] : [told]
}
