import type { DreamId } from '../../../net/protocol'
import type { ModelBuilder } from '../../sculpt/model'

/** Aqualot lies at anchor, too large for a plinth, so she has a sculpture for the open water, a plainer one for when she is seen from the board, and a berth for her plot. */
export type SculptureId = DreamId | 'aqualot-at-sea' | 'aqualot-afar' | 'aqualot-berth'

/** One chunk for each dream, fetched only when it is about to be shown. */
const FILES = import.meta.glob<Record<string, ModelBuilder>>(['../*.ts', '!../yacht*.ts', '!../*.test.ts'])

const pascalCase = (id: string) => id.replace(/(^|-)(.)/g, (_, _dash, letter: string) => letter.toUpperCase())

/** The builder for a sculpture: equestrian-estate is buildEquestrianEstate in equestrianEstate.ts. Rejects if the download fails. */
export async function loadDream(id: SculptureId): Promise<ModelBuilder> {
  const name = pascalCase(id)
  const load = FILES[`../${name[0].toLowerCase()}${name.slice(1)}.ts`]
  const builder = load && (await load())[`build${name}`]
  if (!builder) throw new Error(`There is no sculpture for ${id}.`)
  return builder
}
