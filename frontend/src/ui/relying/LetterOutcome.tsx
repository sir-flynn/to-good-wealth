import { money } from '../../net/money'
import type { Outcome } from '../../net/protocol'
import text from '../common/text.module.css'
import { signed } from '../logic/fame'

interface Props { outcome: Outcome }

/** What a letter turned out to be, and what comes of the answer. A true one is remembered. */
export function LetterOutcome({ outcome: { paid = 0, text: story, because = '', change, reputation } }: Props) {
  return (
    <>
      <p className={text.note}>{paid > 0 ? `You put it right, for ${money(paid)}.` : 'You left it.'}{change !== 0 && ` Reputation ${signed(change)}, to ${reputation}.`}</p>
      <p className={text.body}>{story}</p>
      <p className={text.body}><strong>{because}</strong></p>
    </>
  )
}
