import type { Country } from './kind'

const folders = import.meta.glob<{ country: Country }>('./*/country.ts')
export const countryIds = Object.keys(folders).map((file) => file.split('/')[1]).sort()
/** The stand-in for a place's land. Only the studio and the tests ask for it: it is in no build of the game. */
export async function countryOf(id: string): Promise<Country> {
  const file = `./${id}/country.ts`
  return Object.hasOwn(folders, file) ? (await folders[file]()).country : {}
}
