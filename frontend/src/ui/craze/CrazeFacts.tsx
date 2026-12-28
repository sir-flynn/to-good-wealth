import type { CrazeCard, Player } from '../../net/protocol'
import { Explain } from '../common/Explain'
import text from '../common/text.module.css'
import { allWorths, ruleFor, timeInHand, turnsSoFar, worthLine } from '../logic/craze'
import styles from './CrazeFacts.module.css'
import { Ladder } from './Ladder'

interface Props { face: CrazeCard; player: Player; mine: boolean }

/** Below the story: the rule or the hint, and where the clock stands. Everybody else is told how long is left too, and what could be answered. */
export function CrazeFacts({ face, player, mine }: Props) {
  const { craze } = player
  if (!craze) return null
  const last = face.step === 4
  const rule = ruleFor(face, mine)
  return (
    <div className={styles.facts}>
      {!mine && <p className={text.note}>{timeInHand(player, false)}</p>}
      {rule && <p className={styles.how}>{rule}</p>}
      {!craze.spoiled && <Ladder ladder={face.ladder} minutes={craze.minutes} />}
      {last
        ? craze.past.length > 0 && <p className={styles.small}>{mine ? 'Your' : 'Their'} turns so far: {turnsSoFar(craze)}</p>
        : <p className={styles.small}>{worthLine(face, craze.minutes)}<Explain about="each step worth">{allWorths(face)}</Explain></p>}
      {!mine && (
        <ul className={styles.choices} aria-label="What they can answer">
          {face.answers.map(({ label, detail }) => <li key={label}><strong>{label}.</strong> {detail}.</li>)}
        </ul>
      )}
    </div>
  )
}
