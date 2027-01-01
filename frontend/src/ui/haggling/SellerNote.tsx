import type { Card } from '../../net/protocol'
import text from '../common/text.module.css'
import { outcome, sellerHindsight, stillOpen } from '../logic/haggling'
import styles from './Haggling.module.css'

export const READING =
  'The asking price is an opening position. Somebody in a hurry may take a lot less. Somebody with other buyers, or no need of the money, may sell to one of them if you push. What you hear is usually the truth, but not always.'

/** How the seller took an offer and, once it is settled, how low they would have gone. */
export function SellerNews({ card, mine }: { card: Card; mine: boolean }) {
  const result = outcome(card)
  const hindsight = mine && sellerHindsight(card)
  if (!card.haggle && !hindsight) return null
  return (
    <div className={styles.seller}>
      {card.haggle && <p className={text.body}>{card.haggle.reply}</p>}
      {result && <p className={text.note}>{result}{mine && stillOpen(card) && ` ${stillOpen(card)}`}</p>}
      {hindsight && <p>{hindsight}</p>}
    </div>
  )
}

/** Who is selling and what, in one breath. On a big deal the words about it come first, as they are all there is to go by. */
export function Story({ card: { seller, body, sayso } }: { card: Card }) {
  return <p>{sayso ? `${body} ${seller ?? ''}` : `${seller ?? ''} ${body}`}</p>
}
