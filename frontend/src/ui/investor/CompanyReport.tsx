import { useState, type ReactNode } from 'react'
import { money } from '../../net/money'
import type { Abroad, GameState, Listing, Player, SaleTax } from '../../net/protocol'
import { BorrowLink } from '../afford/BorrowLink'
import { CashCheck } from '../afford/CashCheck'
import { Purchase } from '../afford/Purchase'
import { Button } from '../common/Button'
import { FactList } from '../common/FactList'
import { QuantityStepper } from '../common/QuantityStepper'
import { Section } from '../common/Section'
import text from '../common/text.module.css'
import { figures, isFullStake, latest, mostShares, priceMove, stakeIn, stakeLine, tradeNews, type Trade as Asked } from '../logic/investing'
import { quickSale } from '../logic/gains'
import { lendersOpen } from '../logic/loans'
import { stepFor } from '../logic/shares'
import { SaleNote } from '../tax/SaleNote'
import type { ActionSender } from '../turn/useAction'
import styles from './InvestorReports.module.css'

interface Props extends ActionSender { company: Listing; state: GameState; me: Player; open: boolean }

/** One company: its price, its latest report with the figures behind it, the ones before, and buying or selling. */
export function CompanyReport({ company, state, me, open, act, busy }: Props) {
  const [asked, setAsked] = useState<Asked>()
  const report = latest(company)
  const stake = stakeIn(me, company.id)
  const held = stake?.qty ?? 0
  const done = asked && tradeNews(asked, company.name, held)
  // In The Good Life the market pays what a quick sale does, and the Ministry has its part of it. In The Grind there is no tax on a sale.
  const saleOf = (qty: number) => (stake && me.taxes ? quickSale(stake, qty, me.taxes) : undefined)
  const trade = (verb: Asked['verb'], qty: number) => {
    setAsked({ verb, qty, price: company.price, held, tax: verb === 'Sell' ? saleOf(qty)?.tax : 0 })
    act({ type: verb === 'Buy' ? 'invest' : 'divest', companyId: company.id, qty, price: company.price, held })
  }
  const earlier = company.reports.slice(0, -1).reverse()
  return (
    <Section title={company.name}>
      <p className={text.quiet}>{company.about}</p>
      <p className={styles.price}><span className={text.figure}>{money(company.price)}</span> a share{priceMove(company)}</p>
      <div>
        <p><strong>{report.title}</strong></p>
        <p className={text.body}>{report.body}</p>
      </div>
      <FactList facts={figures(report)} />
      {earlier.length > 0 && (
        <details className={styles.earlier}>
          <summary>Earlier reports ({earlier.length})</summary>
          <ul>
            {earlier.map((past, i) => (
              <li key={earlier.length - i}>
                <strong>{past.title}, {money(past.price)} a share</strong>
                <span className={text.quiet}>{figures(past).map(({ label, value }) => `${label}: ${value.toLowerCase()}`).join('. ')}.</span>
              </li>
            ))}
          </ul>
        </details>
      )}
      {stake && <p className={text.note}>{stakeLine(stake, company.price)}</p>}
      <p role="status" className={done ? text.note : text.hidden}>{done}</p>
      {open && stake && <Trade key="sell" verb="Sell" company={company} max={held} start={held} busy={busy} onTrade={trade} saleOf={saleOf} abroad={me.taxes?.abroad} />}
      {open && <Buy company={company} state={state} me={me} act={act} busy={busy} onTrade={trade} />}
    </Section>
  )
}

type OnTrade = (verb: Asked['verb'], qty: number) => void

function Buy({ company, state, me, act, busy, onTrade }: Omit<Props, 'open'> & { onTrade: OnTrade }) {
  if (isFullStake(me, company)) return <p className={text.quiet}>You can hold up to one payday's worth of each company out here, and you do.</p>
  const max = mostShares(me, company)
  if (max === 0) {
    return (
      <>
        <CashCheck price={company.price} me={me} />
        <Purchase even price={company.price} label="Buy a share" onBuy={() => onTrade('Buy', 1)} state={state} me={me} act={act} busy={busy} />
      </>
    )
  }
  return (
    <Trade verb="Buy" company={company} max={max} start={Math.max(1, Math.floor(max / 4))} busy={busy} onTrade={onTrade}>
      {lendersOpen(state, me) && <BorrowLink me={me} busy={busy} />}
    </Trade>
  )
}

interface TradeProps { verb: Asked['verb']; company: Listing; max: number; start: number; busy: boolean; onTrade: OnTrade; saleOf?: (qty: number) => SaleTax | undefined; abroad?: Abroad; children?: ReactNode }

/** The button names the company, because three of these stand in one sheet. */
function Trade({ verb, company: { name, price }, max, start, busy, onTrade, saleOf, abroad, children }: TradeProps) {
  const [wanted, setWanted] = useState(start)
  const qty = Math.min(wanted, max)
  const sale = saleOf?.(qty)
  return (
    <div className={styles.trade}>
      <QuantityStepper label={`${name} shares to ${verb.toLowerCase()}`} value={qty} max={max} step={stepFor(max)} onChange={setWanted} />
      {sale && <SaleNote sale={sale} abroad={abroad} />}
      <Button disabled={busy} onClick={() => onTrade(verb, qty)}>{verb} {qty.toLocaleString('en-GB')} {name} for {money(sale?.net ?? qty * price)}</Button>
      {children}
    </div>
  )
}
