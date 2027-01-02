import { useEffect, useRef, useState } from 'react'
import { keepAsking } from '../../../spare'
import type { Detail } from '../../materials/solid'
import { modelGeometry, type ModelGeometry } from '../../sculpt/model'
import { createDreamCache, type Loan } from './dreamCache'
import type { SculptureId } from './loadDream'
import { buildPlinth } from './plinth'
import { sculpt } from './workshop'

/** Six on their plots and Aqualot at sea, and as many again for going back and forth between a few favourites. */
const KEPT = 14
/** How long a plot waits for somebody else to stop changing their mind. */
const SETTLE_MS = 1_000

const cache = createDreamCache(sculpt, KEPT)

/** How many plots show each dream by now, in whatever detail. */
const standing = new Map<SculptureId, number>()

/** Whether somebody who comes closer to a dream finds it there: it stands already, or is ready to. */
export const isThere = (dreamId: SculptureId, detail: Detail) => standing.has(dreamId) || cache.has(dreamId, detail)

/** Has a dream made, and kept for whoever shows it. Returns how to stop asking. */
export function fetchDream(dreamId: SculptureId, detail: Detail, onThere: () => void): () => void {
  let loan: Loan | undefined
  const giveBack = () => {
    loan?.giveBack()
    loan = undefined
  }
  const stop = keepAsking('dreams', async () => {
    giveBack()
    await (loan = cache.borrow(dreamId, detail)).model
  }, onThere)
  return () => {
    stop()
    giveBack()
  }
}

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
      stop = keepAsking('dreams', attempt, () => {}, () => setReady((last) => (last.shown === dreamId ? last : barePlinth())))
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
  useEffect(() => {
    const { shown: here } = ready
    if (!here) return
    standing.set(here, (standing.get(here) ?? 0) + 1)
    return () => {
      const left = standing.get(here)! - 1
      if (left) standing.set(here, left)
      else standing.delete(here)
    }
  }, [ready])
  return ready
}
