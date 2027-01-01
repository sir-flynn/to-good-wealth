import { money } from '../../net/money'
import type { Card, GameState, Player } from '../../net/protocol'
import { Explain } from '../common/Explain'
import { type Fact, FactList } from '../common/FactList'
import { READING } from '../haggling/SellerNote'
import { oneOf } from '../logic/assetClass'
import { shareLoan, shortfall } from '../logic/borrowing'
import { cashNeeded, isDeal } from '../logic/cardMoney'
import { coverageAfter } from '../logic/coverage'
import { lost } from '../logic/haggling'
import { periodOf } from '../logic/words'
import { LiftNote } from '../relying/LiftNote'
import { TradeFacts } from '../vat/TradeFacts'
import { CompanyFacts } from './CompanyFacts'
import styles from './DealMore.module.css'
import type { Terms } from './terms'

interface Props { card: Card; state: GameState; me: Player; terms: Terms }

/** What is worth knowing about a deal and does not decide it: every figure in words, and what it would do to the way out. */
export function DealMore({ card, state, me, terms: { monthly, worth } }: Props) {
  const deal = isDeal(card)
  const open = !card.taken && !lost(card)
  const period = periodOf(me)
  const facts: Fact[] = deal ? [
    { label: `${monthly < 0 ? 'Costs' : 'Pays'} you each ${period}`, value: money(Math.abs(monthly)) },
    { label: 'Full price', value: money(card.price ?? 0) },
    { label: 'Similar ones sell for', value: money(worth), explain: 'What a buyer would base an offer on. If it is well below the full price, you are paying too much, and may never get it back.' },
    { label: 'Mortgage', value: money(card.mortgage ?? 0) },
    { label: card.kind === 'property' ? 'Type of property' : 'Type of business', value: oneOf(card.class ?? '') },
  ] : []
  const { now, after } = coverageAfter(me, monthly - (card.trade?.takes ?? 0))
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
        {open && deal && me.ring === 'inner' && monthly > 0 && (
          <p>
            {after >= 100
              ? 'This would cover all your expenses and get you out of The Grind at the start of your next turn.'
              : `Your passive income would cover ${after}% of expenses, up from ${now}%.`}
          </p>
        )}
        {gap && <p>You are {money(gap.short)} short of the full price.{gap.inReach && ` Borrow ${money(gap.borrow)} for it, and that costs ${money(shareLoan(me, gap.borrow).monthly)} a month.`}</p>}
      </div>
    </details>
  )
}
