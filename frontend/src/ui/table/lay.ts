import type { Moment as Stage } from './stages/props'

/** How a move lies on the table: the dice with what there is to read beside them, a small card about somebody else, or a card dealt to this player. */
export type Lay = 'dice' | 'small' | 'dealt'

/** `own`: it is this player's turn, or the game waits for them. */
export function layOf(stage: Stage, own: boolean): Lay {
  if (stage === 'roll') return 'dice'
  if (stage === 'watch' || stage === 'moving') return 'small'
  if (stage === 'card' || stage === 'letter' || stage === 'sleeping') return own ? 'dealt' : 'small'
  return 'dealt'
}
