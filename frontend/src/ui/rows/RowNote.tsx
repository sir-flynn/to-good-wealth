import { money } from '../../net/money'
import type { GameState, RowCard } from '../../net/protocol'
import text from '../common/text.module.css'
import { Fold } from '../help/Fold'
import { answerPrice, rowChoice, whoseRow } from '../logic/rows'
import styles from './RowNote.module.css'

interface Props { face: RowCard; state: GameState; /** The player whose card it is, when it is not this one. */ watching?: string }

/** What goes with a contract or a notice besides its story: how it is paid for or, once it is answered, when there will be news. */
export function RowNote({ face, state, watching }: Props) {
  const { step, answers, most, more, outcome } = face
  if (outcome) {
    return (
      <>
        <p className={text.quiet}>{rowChoice(face, watching)}</p>
        <p className={text.body}>{watching ? `Then they heard: “${outcome.text}”` : outcome.text}</p>
        {outcome.lesson && <p className={text.note}>{outcome.lesson}</p>}
      </>
    )
  }
  return (
    <>
      {watching && <p className={text.note}>{whoseRow(face, watching, state.row)}</p>}
      {watching && (
        <ul className={styles.answers} aria-label="What they can answer">
          {answers.map((answer) => <li key={answer.label}><span>{answer.label}</span><span>{answerPrice(answer)}</span></li>)}
        </ul>
      )}
      {step === 'notice' && (
        <p className={styles.terms}>
          Taken from {watching ? 'their' : 'your'} next four paydays. If the race ends first, this is settled then. {most ? `The most any of these could cost is ${money(most)}. ` : ''}Saying nothing costs more.
        </p>
      )}
      {more && more.length > 0 && <div className={styles.more}><Fold title="Why they ask">{more.map((line) => <p key={line} className={text.quiet}>{line}</p>)}</Fold></div>}
    </>
  )
}
