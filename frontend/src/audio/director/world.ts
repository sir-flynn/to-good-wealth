import type { Change, Cue } from './cue'

/** The event that touches everybody: heard when it makes the news, when it arrives and when it ends. */
export function worldCues({ before, after }: Change, at: number): Cue[] {
  const phase = after.world?.phase
  if (!phase || phase === before.world?.phase) return []
  return [phase === 'on' ? { id: 'setback-storm', at, gain: 0.6 } : { id: 'ui-notify', at, gain: 0.7 }]
}
