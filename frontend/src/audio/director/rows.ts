import type { Change, Cue } from './cue'

/** A contract abroad: heard when one is offered, when it makes the news and when it is over. */
export function rowCues({ before, after }: Change, at: number): Cue[] {
  const { row } = after
  return !row || (row.id === before.row?.id && row.phase === before.row.phase) ? [] : [{ id: 'ui-notify', at, gain: 0.7 }]
}
