import type { GameState, Player } from '../../net/protocol'
import { audio } from '../../audio'
import { isLastRound, isSealed, placeOf, roundsLeft } from '../logic/closing'
import { scoreOf } from '../logic/standings'
import { plural } from '../logic/words'
import type { OpenPanel } from '../panels'
import styles from './GoalLine.module.css'

interface Props { state: GameState; me: Player; open: OpenPanel }

/** From the start of the countdown to the end, always in view: what wins, how this player stands and how long is left. Tapping it shows the points. */
export function GoalLine({ state, me, open }: Props) {
  const score = scoreOf(state, me.id)
  if (!state.closing || !score) return null
  const points = plural(score.total, 'point')
  return (
    <button
      type="button"
      className={`${styles.line} ${isLastRound(state) ? styles.last : ''}`}
      aria-haspopup="dialog"
      onClick={() => {
        audio.play('ui-click')
        open('table')
      }}
    >
      <span>{isSealed(state) ? 'Standings sealed' : 'Most points wins'}</span>
      <strong>{isSealed(state) ? `You have ${points}` : `${points}, ${placeOf(state, me.id)}`}</strong>
      <strong>{roundsLeft(state)}</strong>
    </button>
  )
}
