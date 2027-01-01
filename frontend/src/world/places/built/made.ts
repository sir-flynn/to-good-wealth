import type { Made } from './kind'

const folders = import.meta.glob<{ made: Made }>('./*/making.ts')
export const madeIds = Object.keys(folders).map((file) => file.split('/')[1]).sort()
/** What the worker needs of a place built by hand, or null where nobody has built it yet. */
export async function madeOf(id: string): Promise<Made | null> {
  const file = `./${id}/making.ts`
  return Object.hasOwn(folders, file) ? (await folders[file]()).made : null
}
