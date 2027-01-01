import { type ReactNode, useEffect, useRef, useState } from 'react'
import type { Letter as Kept, Player } from '../../net/protocol'
import { Button } from '../common/Button'
import text from '../common/text.module.css'
import { SEALS_COPIED, STAMPED, sumsOf } from '../logic/letters'
import { Page, Pages } from '../players/Sheet'
import { usePlaces } from '../table/usePlaces'
import { EnvelopeMark } from './EnvelopeMark'
import { Letter } from './Letter'
import styles from './LetterList.module.css'

const about = ({ round, stamp, false: found }: Kept) => [`Round ${round}`, stamp && STAMPED[stamp], found && 'A false one'].filter(Boolean).join('. ')

/** The list with one of them open beside it or, on a phone, in its place. */
export function LetterList({ letters, me, children }: { letters: Kept[]; me: Player; children?: ReactNode }) {
  const beside = usePlaces().places.form === 'laptop'
  const [reading, setReading] = useState<number | null>(null)
  const [left, setLeft] = useState<number | null>(null)
  const list = useRef<HTMLUListElement>(null)
  const back = useRef<HTMLButtonElement>(null)
  const letter = letters.find(({ no }) => no === reading) ?? (beside ? letters[0] : undefined)
  const alone = !beside && Boolean(letter)
  // on a phone one takes the place of the other, and the focus goes along
  useEffect(() => {
    if (alone) back.current?.focus()
    else if (left !== null) list.current?.querySelector<HTMLElement>(`[data-no="${left}"]`)?.focus()
  }, [alone, left])

  const all = (
    <Page>
      <ul ref={list} className={styles.list}>
        {letters.map((kept) => (
          <li key={kept.no}>
            <Button className={styles.letter} data-no={kept.no} aria-current={(beside && kept === letter) || undefined} onClick={() => setReading(kept.no)}>
              <EnvelopeMark />
              <span>
                <span className={styles.title}>{kept.title}</span>
                <span className={styles.about}>{about(kept)}</span>
              </span>
            </Button>
          </li>
        ))}
      </ul>
      {children}
    </Page>
  )
  const open = letter && (
    <Page>
      {!beside && <Button ref={back} onClick={() => { setLeft(letter.no); setReading(null) }}>All your letters</Button>}
      <OldLetter letter={letter} me={me} />
    </Page>
  )
  return beside ? <Pages>{all}{open}</Pages> : letter ? open : all
}

/** One of them, open again. */
export const OldLetter = ({ letter, me }: { letter: Kept; me: Player }) => (
  <div className={styles.open} role="region" aria-live="polite" aria-label={`From round ${letter.round}`}>
    <p className={text.quiet}>From round {letter.round}</p>
    {letter.false && <p className={text.note}>This was a false one. {SEALS_COPIED}</p>}
    <Letter to={me.name} title={letter.title} body={letter.body} stamp={letter.stamp} sums={sumsOf(letter)} />
  </div>
)
