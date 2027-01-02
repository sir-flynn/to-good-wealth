import { layCauseways } from '../../models/dreams/load/workshop'
import { untilThere } from '../../spare'
import type { Causeways } from './buildCauseways'
import type { Fineness } from './mason'

/** Carries the marks React leaves on a promise it has waited for, so that using one already settled never blinks. */
type Settled<T> = Promise<T> & { status?: 'fulfilled'; value?: T }
const laid = new Map<string, Settled<Causeways>>()

/** The causeways for a level, laid away from the page, and kept for the life of it so that changing level and back costs nothing. */
export function causewaysFor({ detail, surface }: Fineness): Promise<Causeways> {
  const key = `${detail} ${surface}`
  let causeways = laid.get(key)
  if (!causeways) {
    // the board cannot do without them, so where the worker cannot be had the page is held up after all
    const lay = () => layCauseways({ detail, surface }).catch(async () => (await import('./buildCauseways')).buildCauseways({ detail, surface }))
    const laying: Settled<Causeways> = untilThere(`causeways ${key}`, lay)
    void laying.then(value => Object.assign(laying, { status: 'fulfilled', value }))
    laid.set(key, (causeways = laying))
  }
  return causeways
}
