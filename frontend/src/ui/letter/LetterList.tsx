import { useState } from 'react'
import type { Letter as Kept, Player } from '../../net/protocol'
import { Button } from '../common/Button'
import { Dialog } from '../common/Dialog'
import text from '../common/text.module.css'
import { SEALS_COPIED, STAMPED, sumsOf } from '../logic/letters'
import { EnvelopeMark } from './EnvelopeMark'
import { Letter } from './Letter'
import styles from './LetterList.module.css'

const about = ({ round, stamp, false: found }: Kept) => [`Round ${round}`, stamp && STAMPED[stamp], found && 'A false one'].filter(Boolean).join('. ')

export function LetterList({ letters, me }: { letters: Kept[]; me: Player }) {
  const [reading, setReading] = useState<number | null>(null)
  const letter = letters.find(({ no }) => no === reading)
  return (
    <>
      <ul className={styles.list}>
        {letters.map((kept) => (
          <li key={kept.no}>
            <Button className={styles.letter} aria-haspopup="dialog" onClick={() => setReading(kept.no)}>
              <EnvelopeMark />
              <span>
                <span className={styles.title}>{kept.title}</span>
                <span className={styles.about}>{about(kept)}</span>
              </span>
            </Button>
          </li>
        ))}
      </ul>
      {letter && (
        <Dialog title={`From round ${letter.round}`} onClose={() => setReading(null)}>
          <OldLetter letter={letter} me={me} />
        </Dialog>
      )}
    </>
  )
}

/** One of them, open again. */
export const OldLetter = ({ letter, me }: { letter: Kept; me: Player }) => (
  <div className={styles.open}>
    {letter.false && <p className={text.note}>This was a false one. {SEALS_COPIED}</p>}
    <Letter to={me.name} title={letter.title} body={letter.body} stamp={letter.stamp} sums={sumsOf(letter)} />
  </div>
)
