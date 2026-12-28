import { money } from '../../net/money'
import type { Card, Outcome } from '../../net/protocol'
import text from '../common/text.module.css'
import { aboutThem } from '../logic/aboutThem'
import { reputationNews, signed } from '../logic/fame'

interface Props { card: Card; outcome: Outcome; /** The player who answered, when it is not this one. */ watching?: string }

/** How an answer went down, why, and what to take from it. */
export function OutcomeNote({ card, outcome, watching }: Props) {
  const { chosen, change, text: story, style, notes, lesson, paid, because } = outcome
  const said = card.publicity?.answers[chosen]
  return (
    <>
      <p>
        <span className={text.note}>{watching ? `${watching}: reputation ${signed(change)}, to ${outcome.reputation}.` : reputationNews(outcome)}</span>{' '}
        <span className={text.quiet}>{watching ? 'They chose' : 'You chose'}: {said ? said.charAt(0).toLowerCase() + said.slice(1) : 'to say nothing'}{paid ? `, for ${money(paid)}` : ''}.</span>
      </p>
      <p className={text.body}>{watching ? `Then they heard: “${story}”` : story}</p>
      {!watching && style && <p className={text.body}>{style}</p>}
      {!watching && notes.map((note) => <p key={note} className={text.quiet}>{note}</p>)}
      {because && <p className={text.body}>{watching ? aboutThem(because, watching) : because}</p>}
      <p className={text.quiet}>{lesson}</p>
    </>
  )
}
