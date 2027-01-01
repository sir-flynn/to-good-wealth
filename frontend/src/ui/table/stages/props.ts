import type { GameState, HomeQuestion, Legacy, Player } from '../../../net/protocol'
import type { ActionSender } from '../../turn/useAction'

/** Everything that a turn may be at. Each has a file of its own here, so that whoever changes one opens no other. */
export type Moment = 'paused' | 'dream' | 'clock' | 'legacy' | 'opening' | 'arrived' | 'moving' | 'roll' | 'choose' | 'watch' | 'sleeping' | 'letter' | 'card'

/** The moments that lie on the table as a card. */
export type Dealt = Extract<Moment, 'card' | 'letter' | 'sleeping' | 'dream' | 'clock' | 'legacy'>

export interface StageProps extends ActionSender {
  state: GameState
  me: Player
  /** The game waits for this player. */
  waiting: boolean
  /** The same for as long as it is the same question: for what has to begin afresh with the next one. */
  moment: string
  /** For news that stays until it has been read. */
  onCarryOn: () => void
  /** Whose dream the news is about. */
  buyer: Player | null
  legacy: Legacy | null
  /** What a month that could not be paid for asks. */
  question: HomeQuestion | undefined
}
