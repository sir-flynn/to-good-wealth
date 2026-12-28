import { useState, type ReactNode } from 'react'
import { money } from '../../net/money'
import type { GameState, Listing, Player } from '../../net/protocol'
import { BorrowLink } from '../afford/BorrowLink'
import { CashCheck } from '../afford/CashCheck'
import { Purchase } from '../afford/Purchase'
import { Button } from '../common/Button'
import { FactList } from '../common/FactList'
import { QuantityStepper } from '../common/QuantityStepper'
import { Section } from '../common/Section'
import text from '../common/text.module.css'
import { figures, latest, stakeIn, stakeLine } from '../logic/investing'
import { bankOpen } from '../logic/loans'
import { maxShares, stepFor } from '../logic/shares'
import type { ActionSender } from '../turn/useAction'
import styles from './InvestorReports.module.css'

interface Props extends ActionSender { company: Listing; state: GameState; me: Player; open: boolean }

/** One company: its price, its latest report with the figures behind it, the ones before, and buying or selling. */
export function CompanyReport({ company, state, me, open, act, busy }: Props) {
  const report = latest(company)
  const stake = stakeIn(me, company.id)
  const earlier = company.reports.slice(0, -1).reverse()
  return (
    <Section title={company.name}>
      <p className={text.quiet}>{company.about}</p>
      <p className={styles.price}><span className={text.figure}>{money(company.price)}</span> a share</p>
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
      {open && stake && (
        <Trade key="sell" verb="Sell" max={stake.qty} start={stake.qty} price={company.price} busy={busy}
          onTrade={(qty) => act({ type: 'divest', companyId: company.id, qty })} />
      )}
      {open && <Buy company={company} state={state} me={me} act={act} busy={busy} />}
    </Section>
  )
}

function Buy({ company, state, me, act, busy }: Omit<Props, 'open'>) {
  const max = maxShares(me.cash, company.price)
  if (max === 0) {
    return (
      <>
        <CashCheck price={company.price} me={me} />
        <Purchase even price={company.price} label="Buy a share" onBuy={() => act({ type: 'invest', companyId: company.id, qty: 1 })} state={state} me={me} act={act} busy={busy} />
      </>
    )
  }
  return (
    <Trade verb="Buy" max={max} start={Math.max(1, Math.floor(max / 4))} price={company.price} busy={busy}
      onTrade={(qty) => act({ type: 'invest', companyId: company.id, qty })}>
      {bankOpen(state, me) && <BorrowLink me={me} busy={busy} />}
    </Trade>
  )
}

interface TradeProps { verb: 'Buy' | 'Sell'; max: number; start: number; price: number; busy: boolean; onTrade: (qty: number) => void; children?: ReactNode }

function Trade({ verb, max, start, price, busy, onTrade, children }: TradeProps) {
  const [wanted, setWanted] = useState(start)
  const qty = Math.min(wanted, max)
  return (
    <div className={styles.trade}>
      <QuantityStepper label={`Shares to ${verb.toLowerCase()}`} value={qty} max={max} step={stepFor(max)} onChange={setWanted} />
      <Button disabled={busy} onClick={() => onTrade(qty)}>{verb} {qty.toLocaleString('en-GB')} for {money(qty * price)}</Button>
      {children}
    </div>
  )
}
