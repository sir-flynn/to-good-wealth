import type { Ring, SpaceKind } from '../net/protocol'

export interface Spot { ring: Ring; pos: number }

export const INNER_COUNT = 24
export const OUTER_COUNT = 32
export const ringCount = (ring: Ring) => (ring === 'inner' ? INNER_COUNT : OUTER_COUNT)

/** Dream spaces in the order they come round the ring. The server says which dream is on each. */
export const DREAM_SPACES = [4, 9, 12, 20, 25, 28]
/** Where a big deal waits. The other spaces that nothing else is on are hotels. */
const OUTER_DEALS = [7, 17, 27]
const OUTER_VISITS = [2, 5, 10, 13, 18, 21, 26, 29]
const INNER_SINGLES: Record<number, SpaceKind> = { 4: 'giving', 12: 'baby', 20: 'redundancy' }

function innerKind(i: number): SpaceKind {
  if (i % 8 === 0) return 'payday'
  if (i % 8 === 2) return 'splurge'
  if (i % 8 === 5) return 'company'
  if (i % 8 === 6) return 'market'
  if (i % 8 === 7) return 'bill'
  return INNER_SINGLES[i] ?? 'opportunity'
}

function outerKind(i: number): SpaceKind {
  if (i % 8 === 0) return 'payday'
  if (DREAM_SPACES.includes(i)) return 'dream'
  if (OUTER_DEALS.includes(i)) return 'deal'
  if (i % 16 === 6) return 'setback'
  if (i % 16 === 14) return 'giving'
  return OUTER_VISITS.includes(i) ? 'visit' : 'venture'
}

/** The rules fix the kind of every space, so the paving never has to be rebuilt when a game starts. */
export const KINDS: Record<Ring, SpaceKind[]> = {
  inner: Array.from({ length: INNER_COUNT }, (_, i) => innerKind(i)),
  outer: Array.from({ length: OUTER_COUNT }, (_, i) => outerKind(i)),
}
