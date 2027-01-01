import { money } from '../../net/money'
import type { Card, Outcome } from '../../net/protocol'
import text from '../common/text.module.css'
import { reputationNews } from '../logic/fame'

interface Props { card: Card; outcome: Outcome }

/** How an answer went down, why, and what to take from it. */
export function OutcomeNote({ card, outcome }: Props) {
  const { chosen, text: story, style, notes, lesson, paid, because } = outcome
  const said = card.publicity?.answers[chosen]
  return (
    <>
      <p>
        <span className={text.note}>{reputationNews(outcome)}</span>{' '}
        <span className={text.quiet}>You chose: {said ? said.charAt(0).toLowerCase() + said.slice(1) : 'to say nothing'}{paid ? `, for ${money(paid)}` : ''}.</span>
      </p>
      <p className={text.body}>{story}</p>
      {style && <p className={text.body}>{style}</p>}
      {notes.map((note) => <p key={note} className={text.quiet}>{note}</p>)}
      {because && <p className={text.body}>{because}</p>}
      <p className={text.quiet}>{lesson}</p>
    </>
  )
}
