import type { GameState } from '../../net/protocol'
import { useGame } from '../../net/store'
import { Button } from '../common/Button'
import text from '../common/text.module.css'
import { namesOf } from '../logic/calling'
import { stillWatching } from '../logic/finale'
import { listOf } from '../logic/words'
import styles from './CarryOn.module.css'

const NAMED = 2 // more names than this would push the results off the screen

/** Playing on with the result kept safe, once somebody wants to and everybody else has answered. */
export function CarryOn({ state, myId, first = true }: { state: GameState; myId: string; /** It is the one thing to do next. */ first?: boolean }) {
  const send = useGame((s) => s.send)
  const answer = (option: 0 | 1) => () => send({ type: 'carryOn', option })
  const vote = state.result?.carryOn
  const watching = stillWatching(state)
  const some = (ids: string[]) => (ids.length > NAMED ? `${ids.length} of you` : namesOf(state, ids))
  if (watching.length > 0) return <p className={`${text.quiet} ${styles.note}`}>{watching.length > NAMED ? `${watching.length} of you` : listOf(watching)} {watching.length === 1 ? 'is' : 'are'} still seeing how it ended.</p>
  if (!vote) return <Button primary={first} cue="ui-confirm" onClick={answer(0)}>Carry on living</Button>

  const waiting = `Waiting for ${some(vote.waiting)}. Anybody who does not answer is played for.`
  if (vote.yes.includes(myId)) {
    return (
      <div className={styles.asked} role="status">
        <p className={text.note}>You are carrying on. {waiting}</p>
        <Button cue="ui-cancel" onClick={answer(1)}>Not after all</Button>
      </div>
    )
  }
  return (
    <div className={styles.asked} role="group" aria-label="Carry on living">
      <p className={text.note}>{some(vote.yes)} would like to carry on living, with this result kept safe. {vote.waiting.includes(myId) ? 'Will you?' : waiting}</p>
      <Button primary cue="ui-confirm" onClick={answer(0)}>Carry on too</Button>
      {vote.waiting.includes(myId) && <Button cue="ui-cancel" onClick={answer(1)}>No, thank you</Button>}
    </div>
  )
}
