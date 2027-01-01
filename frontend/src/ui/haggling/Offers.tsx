import type { Ref } from 'react'
import { money } from '../../net/money'
import type { Card, GameState, Player } from '../../net/protocol'
import { BorrowRest } from '../afford/BorrowRest'
import { GapNote } from '../afford/GapNote'
import { Button } from '../common/Button'
import { Explain } from '../common/Explain'
import { shareLoan, shortfall } from '../logic/borrowing'
import { monthlyGain } from '../logic/cardMoney'
import { depositAt } from '../logic/haggling'
import { choosesQuarter, QuarterChoice } from '../quarters/QuarterChoice'
import type { ActionSender } from '../turn/useAction'
import styles from './Haggling.module.css'

const DISCOUNT =
  'A lower price comes off the deposit you pay today first, down to half of it. Anything more comes off the mortgage, so you keep more when you sell. What comes in and goes out each month stays the same. Being turned down does not touch your credit score.'

interface Props { card: Card; state: GameState; me: Player }

/** What there is to know before an offer: the seller, the rule, and what borrowing for the full price would do. */
export function OfferWords({ card, state, me }: Props) {
  const gap = shortfall(card.cost ?? 0, me, state)
  return (
    <>
      <p className={styles.beside}>{card.seller}</p>
      <p className={styles.rule}>You get one offer.<Explain about="a lower price worth">{DISCOUNT}</Explain> The seller may sell to somebody else, and you can still walk away afterwards.</p>
      <p className={styles.rule}>Similar ones sell for {money(card.worth ?? card.price ?? 0)}.</p>
      {gap && <p>{gap.inReach && 'For the full price: '}<GapNote gap={gap} me={me} price={card.cost ?? 0} monthly={monthlyGain(card, me)} deal /></p>}
    </>
  )
}

interface RowProps extends Props { label: string; price: number; shut?: boolean; busy: boolean; onPress: () => void; ref?: Ref<HTMLButtonElement> }

/** One price: what it takes now, what the mortgage would be and, where there is not the cash for it, the loan it would need. */
function Row({ card, state, me, label, price, shut, busy, onPress, ref }: RowProps) {
  const now = depositAt(card, price)
  const gap = shortfall(now, me, state)
  const less = Math.round((1 - price / Math.max(1, card.price ?? 0)) * 100)
  const pairs = [
    [`${label} ${money(price)}`, `${money(now)} now`],
    [`${money(price - now)} mortgage`, gap ? `${money(gap.short)} short` : less > 0 ? `${less}% less` : `leaves ${money(me.cash - now)}`],
    ...(gap?.inReach ? [[`Borrow ${money(gap.borrow)}`, `${money(shareLoan(me, gap.borrow).monthly)} a month`]] : []),
  ]
  return (
    <Button ref={ref} className={styles.offer} disabled={!shut && busy} aria-disabled={shut || undefined} onClick={onPress}>
      {pairs.map(([what, then]) => <span key={what}><span>{what}<span className={styles.pause}>, </span></span><span>{then}<span className={styles.pause}>. </span></span></span>)}
    </Button>
  )
}

interface OffersProps extends Props, ActionSender { /** Ignores the second half of a double tap. */ whenSettled: (press: () => void) => void; goTo: Ref<HTMLDivElement>; onBack: () => void }

/** The same half where a big deal may stand in one of two quarters. */
export const Places = ({ card, state, me, act, busy, whenSettled, goTo, onBack }: OffersProps) => (
  <div ref={goTo} tabIndex={-1} className={styles.offers} role="group" aria-label="Where it would stand">
    <QuarterChoice card={card} state={state} me={me} act={(action) => whenSettled(() => act(action))} busy={busy} />
    <div className={styles.foot}><Button cue="ui-cancel" onClick={() => whenSettled(onBack)}>Back</Button></div>
  </div>
)

/** The lower half of a deal, turned over: the full price and the offers, each with what it takes now. */
export function Offers({ card, state, me, act, busy, whenSettled, goTo, onBack }: OffersProps) {
  const full = card.price ?? 0
  const gap = shortfall(card.cost ?? 0, me, state)
  const shared = { card, state, me, busy }
  return (
    <div ref={goTo} tabIndex={-1} className={styles.offers} role="group" aria-label="Your offer">
      {(gap || !choosesQuarter(card, state)) && <Row {...shared} label="Pay the full" price={full} shut={gap !== null} onPress={() => whenSettled(() => act({ type: 'buy' }))} />}
      {card.offers?.map((price) => <Row key={price} {...shared} label="Offer" price={price} onPress={() => whenSettled(() => act({ type: 'haggle', amount: price }))} />)}
      <div className={styles.foot}>
        <Button cue="ui-cancel" onClick={() => whenSettled(onBack)}>Back</Button>
        {gap && <BorrowRest gap={gap} state={state} me={me} act={(action) => whenSettled(() => act(action))} busy={busy} />}
      </div>
    </div>
  )
}
