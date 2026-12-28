import { money } from '../../net/money'
import type { CrazeCard, Player } from '../../net/protocol'
import text from '../common/text.module.css'
import { crazeResult, turnsSoFar } from '../logic/craze'
import { Clock } from './Clock'
import styles from './CrazeOutcome.module.css'
import { Ladder } from './Ladder'

interface Props { face: CrazeCard; player: Player; mine: boolean }

const moved = (cash: number) => (cash === 0 ? '' : cash > 0 ? ` ${money(cash)} came in.` : ` It cost ${money(-cash)}.`)

/** What came of an answer: the clock, what happened and why. The story is told to whoever answered, so everybody else is told whose it is. */
export function CrazeOutcome({ face, player, mine }: Props) {
  const { outcome, answers, ladder, step } = face
  if (!outcome || !player.craze) return null
  const { past, spoiled, ended } = player.craze
  const given = ended === 'given'
  const answer = answers[outcome.chosen]
  const who = mine ? 'You' : 'They'
  return (
    <>
      <p className={`${styles.result} ${outcome.doubled || given ? styles.lit : ''}`}>
        {!spoiled && <Clock minutes={outcome.minutes} size={40} />}
        <strong>{crazeResult(face, player, mine)}</strong>
      </p>
      {!given && <p className={text.quiet}>{answer ? `${who} chose: ${answer.label}.${moved(answer.cash)}` : `${who} did not answer.`}</p>}
      {!mine && <p className={text.quiet}>What {player.name} was told:</p>}
      <p className={`${text.body} ${styles.told}`}>{outcome.text}</p>
      {outcome.why && <p className={`${styles.why} ${styles.told}`}>{outcome.why}</p>}
      {outcome.ending && <p className={`${text.body} ${styles.told}`}>{outcome.ending}</p>}
      {!spoiled && !given && <Ladder ladder={ladder} minutes={outcome.minutes} />}
      {step === 4 && !given && past.length > 0 && <p className={text.quiet}>{mine ? 'Your' : 'Their'} turns: {turnsSoFar(player.craze)}</p>}
    </>
  )
}
