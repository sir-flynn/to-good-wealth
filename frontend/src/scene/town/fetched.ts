// What only some towns have, which the worker fetches when the first of them comes: the public works of a town that has grown, and the buildings that are
// like nothing else.
import type { Base } from './cards'
import type { Town } from './describe'

/** The buildings in recipes/grand.ts, by their base. */
export const GRAND = {
  station: 'station', cinema: 'cinema', 'bus-station-offices': 'busStationOffices', library: 'library', lighthouse: 'lighthouse', mill: 'mill', 'ski-lodge': 'skiLodge', 'fire-station': 'fireStation',
  islet: 'islet', viaduct: 'viaduct', terminal: 'terminal', 'dock-warehouse': 'dockWarehouse', 'print-works': 'printWorks',
} as const satisfies Partial<Record<Base, string>>

/** The public works that have a plot of their own, which is a garden until they are built. */
export const ON_A_PLOT: ReadonlySet<string> = new Set(['fish-market', 'customs-house', 'domed-hall', 'pump-room', 'palm-house', 'net-lofts', 'boat-hall', 'covered-market', 'corn-exchange', 'guildhall'])

const here: { works?: typeof import('./works'); grand?: typeof import('./recipes/grand') } = {}
function have<K extends keyof typeof here>(what: K) {
  const found = here[what]
  if (!found) throw new Error(`Nobody has fetched the ${what} for this town.`)
  return found as NonNullable<(typeof here)[K]>
}
export const works = () => have('works')
export const grand = () => have('grand')

/** To be waited for before a town is drawn. */
export async function fetchFor({ works: built, blocks }: Pick<Town, 'works' | 'blocks'>) {
  const isGrand = blocks.some(({ buildings }) => buildings.some(({ base }) => Object.hasOwn(GRAND, base)))
  await Promise.all([
    built.length && !here.works && import('./works').then((module) => { here.works = module }),
    isGrand && !here.grand && import('./recipes/grand').then((module) => { here.grand = module }),
  ])
}
/** For whoever draws every sort, as the tests and the test stands do. */
export async function fetchAll() { [here.works, here.grand] = await Promise.all([import('./works'), import('./recipes/grand')]) }
