import { money } from '../../net/money'
import type { Card, GameState, Player } from '../../net/protocol'
import { Explain } from '../common/Explain'
import { type Fact, FactList } from '../common/FactList'
import { READING } from '../haggling/SellerNote'
import { oneOf } from '../logic/assetClass'
import { shareLoan, shortfall } from '../logic/borrowing'
import { cashNeeded, isDeal } from '../logic/cardMoney'
import { coverage } from '../logic/coverage'
import { lost } from '../logic/haggling'
import { LiftNote } from '../relying/LiftNote'
import { TradeFacts } from '../vat/TradeFacts'
import { CompanyFacts } from './CompanyFacts'
import styles from './DealMore.module.css'
import type { Terms } from './terms'

interface Props { card: Card; state: GameState; me: Player; terms: Terms }

/** What is worth knowing about a deal and does not decide it: what it is, and where its player stands on the way out. What it would come to is for them to work out. */
export function DealMore({ card, state, me, terms: { worth } }: Props) {
  const deal = isDeal(card)
  const open = !card.taken && !lost(card)
  const facts: Fact[] = deal ? [
    { label: 'Full price', value: money(card.price ?? 0) },
    { label: 'Similar ones sell for', value: money(worth), explain: 'What a buyer would base an offer on. If it is well below the full price, you are paying too much, and may never get it back.' },
    { label: 'Mortgage', value: money(card.mortgage ?? 0) },
    { label: card.kind === 'property' ? 'Type of property' : 'Type of business', value: oneOf(card.class ?? '') },
  ] : []
  const gap = open && card.offers?.length ? shortfall(cashNeeded(card), me, state) : null // otherwise it stands with the answers
  return (
    <details className={styles.more}>
      <summary>More about it</summary>
      <div className={styles.list}>
        {deal && <FactList facts={facts} />}
        {card.kind === 'company' && <CompanyFacts card={card} />}
        <TradeFacts card={card} me={me} mine />
        <LiftNote card={card} />
        {deal && card.seller && <p>Sellers let on how much they need a sale.<Explain about="the seller telling you">{READING}</Explain></p>}
        {open && card.kind === 'business' && !card.sayso && <p>Start-ups sometimes close. One that has grown does not.</p>}
        {open && deal && me.ring === 'inner' && <p>Your passive income covers {coverage(me)}% of your expenses. Whatever this leaves you each month counts towards that, and whatever it costs you counts against it.</p>}
        {gap && <p>You are {money(gap.short)} short of the full price.{gap.inReach && ` Borrow ${money(gap.borrow)} for it, and that costs ${money(shareLoan(me, gap.borrow).monthly)} a month.`}</p>}
      </div>
    </details>
  )
}
