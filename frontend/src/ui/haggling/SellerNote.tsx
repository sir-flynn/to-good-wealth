import type { Card } from '../../net/protocol'
import { Explain } from '../common/Explain'
import text from '../common/text.module.css'
import { outcome, sellerHindsight, stillOpen } from '../logic/haggling'
import styles from './Haggling.module.css'

const READING =
  'The asking price is an opening position. Somebody in a hurry may take a lot less. Somebody with other buyers, or no need of the money, may sell to one of them if you push. What you hear is usually the truth, but not always.'

// The answer arrives while the panel is still scrolled down to the offers.
const bringIntoView = (reply: HTMLElement | null) => reply?.scrollIntoView({ block: 'center' })

/** Who is selling, how they took an offer and, once it is settled, how low they would have gone. */
export function SellerNote({ card, mine, short }: { card: Card; mine: boolean; /** Of the price, so what the thing pays matters more than who is selling. */ short: boolean }) {
  if (!card.seller) return null
  const result = outcome(card)
  const hindsight = mine && sellerHindsight(card)
  return (
    <div className={`${styles.seller} ${short && !card.haggle ? styles.later : ''}`}>
      <p className={text.quiet}>{card.seller}{(card.offers || card.haggle || card.taken) && <Explain about="the seller telling you">{READING}</Explain>}</p>
      {card.haggle && <p ref={bringIntoView} className={text.body}>{card.haggle.reply}</p>}
      {result && <p className={text.note}>{result}{mine && stillOpen(card) && ` ${stillOpen(card)}`}</p>}
      {hindsight && <p className={text.quiet}>{hindsight}</p>}
    </div>
  )
}
