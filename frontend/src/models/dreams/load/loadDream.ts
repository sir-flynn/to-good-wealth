import type { DreamId } from '../../../net/protocol'
import type { ModelBuilder } from '../../sculpt/model'

/** One chunk for each dream, fetched only when it is about to be shown. */
const FILES = import.meta.glob<Record<string, ModelBuilder>>(['../*.ts', '!../yacht*.ts'])

const pascalCase = (id: string) => id.replace(/(^|-)(.)/g, (_, _dash, letter: string) => letter.toUpperCase())

/** The builder for a dream: equestrian-estate is buildEquestrianEstate in equestrianEstate.ts. Rejects if the download fails. */
export async function loadDream(dreamId: DreamId): Promise<ModelBuilder> {
  const name = pascalCase(dreamId)
  const load = FILES[`../${name[0].toLowerCase()}${name.slice(1)}.ts`]
  const builder = load && (await load())[`build${name}`]
  if (!builder) throw new Error(`There is no sculpture for ${dreamId}.`)
  return builder
}
