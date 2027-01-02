import { money } from '../../net/money'
import type { RowCard } from '../../net/protocol'
import text from '../common/text.module.css'
import { Fold } from '../help/Fold'
import { rowChoice } from '../logic/rows'
import styles from './RowNote.module.css'

interface Props { face: RowCard }

/** What goes with a contract or a notice besides its story: how it is paid for or, once it is answered, when there will be news. */
export function RowNote({ face }: Props) {
  const { step, most, more, outcome } = face
  if (outcome) {
    return (
      <>
        <p className={text.quiet}>{rowChoice(face)}</p>
        <p className={text.body}>{outcome.text}</p>
        {outcome.lesson && <p className={text.note}>{outcome.lesson}</p>}
      </>
    )
  }
  return (
    <>
      {step === 'notice' && (
        <p className={styles.terms}>
          Taken from your next four paydays. If the race ends first, this is settled then. {most ? `The most any of these could cost is ${money(most)}. ` : ''}Saying nothing costs more.
        </p>
      )}
      {more && more.length > 0 && <Fold title="Why they ask">{more.map((line) => <p key={line} className={text.quiet}>{line}</p>)}</Fold>}
    </>
  )
}
