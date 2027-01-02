import type { Detail } from '../../materials/solid'
import type { ModelGeometry } from '../../sculpt/model'
import type { SculptureId } from './loadDream'

export interface Loan { model: Promise<ModelGeometry>; giveBack: () => void }
interface Entry { model: Promise<ModelGeometry>; ready: ModelGeometry | null; holders: number; unwanted: AbortController }

/** A plot that asks for the same dream again, as when somebody comes closer, gives it back first. */
const REGRET_MS = 50

function dispose({ solid, glass }: ModelGeometry) {
  solid.dispose()
  glass?.dispose()
}

/**
 * Keeps the dreams looked at most recently, so going back to one costs nothing. A model is only ever freed once nothing
 * on screen is using it, and one that nobody waits for any more is not made. A failure is not kept, so the next request tries again.
 */
export function createDreamCache(sculpt: (dreamId: SculptureId, detail: Detail, unwanted: AbortSignal) => Promise<ModelGeometry>, limit: number) {
  /** The least recently wanted come first. */
  const entries = new Map<string, Entry>()
  const keyOf = (dreamId: SculptureId, detail: Detail) => `${dreamId} ${detail}`

  function trim() {
    for (const [key, { holders, ready }] of entries) {
      if (entries.size <= limit) return
      if (holders > 0 || !ready) continue
      dispose(ready)
      entries.delete(key)
    }
  }

  function add(key: string, dreamId: SculptureId, detail: Detail): Entry {
    const unwanted = new AbortController()
    const entry: Entry = { model: sculpt(dreamId, detail, unwanted.signal), ready: null, holders: 0, unwanted }
    entry.model.then((model) => {
      entry.ready = model
      trim()
    }, () => {
      if (entries.get(key) === entry) entries.delete(key)
    })
    return entry
  }

  function drop(key: string, entry: Entry) {
    if (entry.holders > 0 || entry.ready || entries.get(key) !== entry) return
    entries.delete(key)
    entry.unwanted.abort()
  }

  return {
    has: (dreamId: SculptureId, detail: Detail) => Boolean(entries.get(keyOf(dreamId, detail))?.ready),
    borrow(dreamId: SculptureId, detail: Detail): Loan {
      const key = keyOf(dreamId, detail)
      const entry = entries.get(key) ?? add(key, dreamId, detail)
      entries.delete(key)
      entries.set(key, entry)
      entry.holders++
      let held = true
      return {
        model: entry.model,
        giveBack() {
          if (!held) return
          held = false
          entry.holders--
          if (entry.ready) trim()
          else setTimeout(drop, REGRET_MS, key, entry)
        },
      }
    },
  }
}
