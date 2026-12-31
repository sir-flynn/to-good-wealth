import type { Journal } from './when'

const KEY = 'tgw-journeys'

let last: Journal | null = null

/** Kept for this tab alone, so that a page that is loaded again does not begin all of its journeys again. */
export function readJournal(): Journal | null {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as Journal | null ?? last
  } catch {
    return last
  }
}

export function keepJournal(journal: Journal) {
  last = journal
  try {
    sessionStorage.setItem(KEY, JSON.stringify(journal))
  } catch {
    // Storage throws in some private windows, where the worst that can happen is a journey more after a reload.
  }
}
