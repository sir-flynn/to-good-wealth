import { money } from '../../net/money'
import type { Outcome } from '../../net/protocol'
import text from '../common/text.module.css'
import { aboutThem } from '../logic/aboutThem'
import { signed } from '../logic/fame'

interface Props { outcome: Outcome; /** The player who answered, when it is not this one. */ watching?: string }

/** What a letter turned out to be, and what comes of the answer. A true one is remembered. */
export function LetterOutcome({ outcome: { paid = 0, text: story, because = '', change, reputation }, watching }: Props) {
  const who = watching ?? 'You'
  return (
    <>
      <p className={text.note}>{paid > 0 ? `${who} put it right, for ${money(paid)}.` : `${who} left it.`}{change !== 0 && ` Reputation ${signed(change)}, to ${reputation}.`}</p>
      <p className={text.body}>{watching ? `Then they heard: “${story}”` : story}</p>
      <p className={text.body}><strong>{watching ? aboutThem(because, watching) : because}</strong></p>
    </>
  )
}
