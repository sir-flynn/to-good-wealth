import type { Approach, Card } from '../../net/protocol'
import { FactList } from '../common/FactList'
import text from '../common/text.module.css'
import { checkVerdict, clueFacts, lesson } from '../logic/approach'
import { capital } from '../logic/relying'
import styles from './Approach.module.css'

interface Props {
  card: Card
  approach: Approach
  /** Only what was found out, where the clues stand with the price. */
  found?: boolean
}

/** The clues to a stranger's offer and, once the player has decided, what it really was. */
export function ApproachFacts({ card, approach, found }: Props) {
  const { check, reveal } = approach
  if (!reveal) {
    return (
      <>
        {check && <Found title={`The check: ${check.title.toLowerCase()}`} body={check.body} />}
        {!found && <FactList facts={clueFacts(approach)} />}
      </>
    )
  }
  const checked = checkVerdict(card)
  return (
    <>
      <Found title={reveal.title} body={reveal.body} />
      <p className={text.body}>{lesson(card)}</p>
      {checked && <p className={text.quiet}>{checked}</p>}
      {reveal.signs.length > 0 && (
        <div>
          <p><strong>{reveal.signs.length === 1 ? 'The warning sign' : 'The warning signs'}</strong></p>
          <ul className={styles.signs}>
            {reveal.signs.map(({ key, text: sign, note }) => (
              <li key={key}><strong>{capital(sign)}.</strong> <span className={text.body}>{note}</span></li>
            ))}
          </ul>
        </div>
      )}
    </>
  )
}

function Found({ title, body }: { title: string; body: string }) {
  return (
    <div>
      <p><strong>{title}</strong></p>
      <p className={text.body}>{body}</p>
    </div>
  )
}
