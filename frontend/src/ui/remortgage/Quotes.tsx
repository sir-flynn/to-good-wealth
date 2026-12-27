import { money } from '../../net/money'
import type { Player, Remortgage, RemortgageQuote } from '../../net/protocol'
import { Button } from '../common/Button'
import text from '../common/text.module.css'
import { askingCost } from '../logic/credit'
import { feePercent, isHome, keepsInGrind, monthlyChange } from '../logic/remortgage'
import styles from './Quotes.module.css'

interface Props { remortgage: Remortgage; me: Player; busy: boolean; onTake: (quote: RemortgageQuote) => void }

/** The amounts the bank offers, each with its fee, and what they do to every month after. */
export function Quotes({ remortgage, me, busy, onTake }: Props) {
  const { quotes } = remortgage
  return (
    <>
      <p><strong>Fee: {feePercent(quotes[0])}% of the whole new mortgage</strong></p>
      <ul className={styles.quotes} aria-label="What the bank offers">
        {quotes.map((quote) => (
          <li key={quote.owed}>
            <Button cue="ui-confirm" disabled={busy} onClick={() => onTake(quote)}>
              <span className={styles.offer}><span>Take {money(quote.cash)}</span> <span className={styles.fee}>after a {money(quote.fee)} fee</span></span>
              <span className={styles.after}>
                {' '}{monthlyChange(remortgage, quote)}. You would owe {money(quote.owed)}.
                {keepsInGrind(me, remortgage, quote) && ' You would no longer leave The Grind on your next turn.'}
              </span>
            </Button>
          </li>
        ))}
      </ul>
      <p className={text.quiet}>
        It puts leaving The Grind further away{isHome(remortgage) ? '' : ', and selling this later pays you less'}. {askingCost(me)}
      </p>
    </>
  )
}
