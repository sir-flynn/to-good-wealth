import { money } from '../../net/money'
import type { CrazeCard, Player } from '../../net/protocol'
import text from '../common/text.module.css'
import { crazeResult, turnsSoFar } from '../logic/craze'
import styles from './CrazeOutcome.module.css'
import { Ladder } from './Ladder'

interface Props { face: CrazeCard; player: Player }

const moved = (cash: number) => (cash === 0 ? '' : cash > 0 ? ` ${money(cash)} came in.` : ` It cost ${money(-cash)}.`)

/** What came of an answer: the clock, what happened and why. */
export function CrazeOutcome({ face, player }: Props) {
  const { outcome, answers, ladder, step } = face
  if (!outcome || !player.craze) return null
  const { past, spoiled, ended } = player.craze
  const given = ended === 'given'
  const answer = answers[outcome.chosen]
  return (
    <>
      <p className={`${styles.result} ${outcome.doubled || given ? styles.lit : ''}`}>
        <strong>{crazeResult(face, player, true)}</strong>
      </p>
      {!given && <p className={text.quiet}>{answer ? `You chose: ${answer.label}.${moved(answer.cash)}` : 'You did not answer.'}</p>}
      <p className={text.body}>{outcome.text}</p>
      {outcome.why && <p className={styles.why}>{outcome.why}</p>}
      {outcome.ending && <p className={text.body}>{outcome.ending}</p>}
      {!spoiled && !given && <Ladder ladder={ladder} minutes={outcome.minutes} />}
      {step === 4 && !given && past.length > 0 && <p className={text.quiet}>Your turns: {turnsSoFar(player.craze)}</p>}
    </>
  )
}
