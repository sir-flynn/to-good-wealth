import type { Palace } from '../../net/protocol'
import { Button } from '../common/Button'
import text from '../common/text.module.css'
import type { ActionSender } from '../turn/useAction'
import { Crest } from './Crest'
import styles from './PalaceLetter.module.css'

interface Props extends ActionSender { letter: NonNullable<Palace['letter']>; to: string }

/** The offer itself. All its answers look alike, since none of them is the right one, and nothing here guesses which would suit whom. */
export function PalaceLetter({ letter: { title, body, answers }, to, act, busy }: Props) {
  return (
    <>
      <article className={styles.letter} aria-label={`Letter: ${title}`}>
        <Crest className={styles.crest} />
        <p className={styles.from}>The Palace</p>
        <p className={styles.to}>To {to}, in confidence</p>
        <h3 className={styles.title}>{title}</h3>
        <p className={styles.body}>{body}</p>
      </article>
      <p className={text.quiet}>It brings no points. It is lost if your reputation ever falls below 30. If you close this without an answer, it waits for you.</p>
      <div className={styles.answers}>
        {answers.map((label, option) => <Button key={label} cue="ui-confirm" disabled={busy} onClick={() => act({ type: 'answerPalace', option })}>{label}</Button>)}
      </div>
    </>
  )
}
