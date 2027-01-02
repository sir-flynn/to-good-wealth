import type { Shown } from './kind'

/** Every folder beside this one is a place built by hand, by the id of its site. No list has to be kept, so branches never meet in one. */
const folders = import.meta.glob<{ shown: Shown }>('./*/shown.ts')
const path = (id: string) => `./${id}/shown.ts`

export const isBuilt = (id: string) => Object.hasOwn(folders, path(id))
export const builtIds = Object.keys(folders).map((file) => file.split('/')[1]).sort()
/** What the page needs of one, or null where nobody has built it yet. */
export const shownOf = async (id: string): Promise<Shown | null> => (isBuilt(id) ? (await folders[path(id)]()).shown : null)
