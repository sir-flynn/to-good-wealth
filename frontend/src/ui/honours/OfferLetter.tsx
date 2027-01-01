import { useEffect } from 'react'
import { audio } from '../../audio'
import type { HonourNews } from '../../net/protocol'
import { Button } from '../common/Button'
import text from '../common/text.module.css'
import type { ActionSender } from '../turn/useAction'
import styles from './OfferLetter.module.css'

interface Props extends ActionSender { letter: NonNullable<HonourNews['letter']>; to: string }

/** The offer itself, as plain as the real ones. All its answers look alike, since none of them is the right one, and nothing here guesses which would suit whom. */
export function OfferLetter({ letter: { title, body, answers }, to, act, busy }: Props) {
  useEffect(() => audio.play('honour-letter'), [])
  return (
    <>
      <article className={styles.letter} data-on="paper" aria-label={`Letter: ${title}`}>
        <header className={styles.head}><span>Cabinet Office</span> <span>In confidence</span></header>
        <p className={styles.to}>To {to}</p>
        <h3 className={styles.title}>{title}</h3>
        <p>{body}</p>
      </article>
      <div className={styles.answers}>
        {answers.map((label, option) => <Button key={label} cue="ui-confirm" disabled={busy} onClick={() => act({ type: 'answerHonour', option })}>{label}</Button>)}
      </div>
      <p className={text.body}>It brings no points, and it is lost if your reputation falls below 30. Close this, and it waits for you. <strong>Only you can see this.</strong></p>
    </>
  )
}
