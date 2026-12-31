import { create } from 'zustand'
import { useGame } from '../../net/store'
import { type Journal, journalFor } from './when'

const KEY = 'tgw-journeys'

const isText = (value: unknown) => typeof value === 'string'
const isRound = (value: unknown) => Number.isInteger(value) && Number(value) >= 0

/** What was stored, if it has the right shape. Another version of the page, or anybody at all, may have written it. */
export function journalIn(stored: string | null): Journal | null {
  try {
    const { code, round, flown, been } = JSON.parse(stored ?? 'null') as Journal
    const right = isText(code) && isRound(round) && been.every(isText) && flown.every(each => isText(each.place) && isRound(each.round))
    return right ? { code, round, flown: flown.map(({ place, round }) => ({ place, round })), been } : null
  } catch {
    return null
  }
}

function recall(): Journal | null {
  try {
    return journalIn(sessionStorage.getItem(KEY))
  } catch {
    return null
  }
}

/** Kept for this tab alone, so that a page that is loaded again does not begin all of its journeys again. */
export const useJournal = create<{ journal: Journal | null }>()(() => ({ journal: recall() }))

export const readJournal = () => useJournal.getState().journal

export function keepJournal(journal: Journal) {
  useJournal.setState({ journal })
  try {
    sessionStorage.setItem(KEY, JSON.stringify(journal))
  } catch {
    // Storage throws in some private windows, where the worst that can happen is a journey more after a reload.
  }
}

/** Each game begins a new journal. This listens from the lobby on, when nothing else here is on the page. */
useGame.subscribe(({ state }, before) => {
  const kept = readJournal()
  if (!kept || !state || state === before.state) return
  const now = journalFor(kept, state)
  if (now !== kept && (kept.code !== now.code || kept.round > 0)) keepJournal(now)
})
