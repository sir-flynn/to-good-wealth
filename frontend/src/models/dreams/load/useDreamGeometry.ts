import { useEffect, useRef, useState } from 'react'
import { reloadIfReplaced } from '../../../newRelease'
import type { Detail } from '../../materials/solid'
import { modelGeometry, type ModelGeometry } from '../../sculpt/model'
import { createDreamCache, type Loan } from './dreamCache'
import type { SculptureId } from './loadDream'
import { persist } from './persist'
import { buildPlinth } from './plinth'
import { sculpt } from './workshop'

/** Six on their plots and Aqualot at sea, and as many again for going back and forth between a few favourites. */
const KEPT = 14
/** How long a plot waits for somebody else to stop changing their mind. */
const SETTLE_MS = 1_000
/** By now it is worth asking whether the files have been replaced by a new release. */
const SUSPICIOUS = 3

const cache = createDreamCache(sculpt, KEPT)

/** `shown` is the dream that `model` is of, which lags behind the one asked for. Undefined until the first arrives. */
interface Ready { shown?: SculptureId | null; model: ModelGeometry | null; loan?: Loan }

const NOTHING: Ready = { model: null }
const barePlinth = (): Ready => ({ shown: null, model: modelGeometry('plinth', 'low', buildPlinth) })

/**
 * The dream asked for, once it is ready. Until then the last one stays, or a bare plinth if this one cannot be fetched,
 * in which case it keeps trying. A dream that is not being looked at closely waits until the choice has settled.
 */
export function useDreamGeometry(dreamId: SculptureId | null, detail: Detail, near: boolean): Ready {
  const [ready, setReady] = useState<Ready>(NOTHING)
  const shown = useRef<SculptureId | null | undefined>(undefined)
  useEffect(() => { shown.current = ready.shown }, [ready])

  useEffect(() => {
    if (dreamId === null) {
      setReady(barePlinth())
      return
    }
    let stop = () => {}
    let loan: Loan | undefined
    const attempt = async () => {
      const asked = (loan = cache.borrow(dreamId, detail))
      try {
        const model = await asked.model
        if (loan !== asked) return // no longer wanted, and given back
        loan = undefined
        setReady({ shown: dreamId, model, loan: asked })
      } catch (error) {
        asked.giveBack()
        throw error
      }
    }
    const start = () => {
      stop = persist(attempt, (failures) => {
        setReady((last) => (last.shown === dreamId ? last : barePlinth()))
        if (failures === SUSPICIOUS) void reloadIfReplaced()
      })
    }
    const settled = near || !shown.current || shown.current === dreamId || cache.has(dreamId, detail)
    const timer = setTimeout(start, settled ? 0 : SETTLE_MS)
    return () => {
      clearTimeout(timer)
      stop()
      loan?.giveBack()
      loan = undefined
    }
  }, [dreamId, detail, near])

  useEffect(() => () => ready.loan?.giveBack(), [ready])
  return ready
}
