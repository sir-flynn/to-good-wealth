import { type ReactNode, useState } from 'react'
import { money } from '../../net/money'
import type { GameState, Listing, Player, Report } from '../../net/protocol'
import { useGame } from '../../net/store'
import { BorrowLink } from '../afford/BorrowLink'
import { CashCheck } from '../afford/CashCheck'
import { Purchase } from '../afford/Purchase'
import { Explain } from '../common/Explain'
import text from '../common/text.module.css'
import { quickSale } from '../logic/gains'
import { figures, isFullStake, latest, marketShut, mostShares, priceMove, stakeIn, stakeLine, tradeNews, type Trade as Asked } from '../logic/investing'
import { lendersOpen } from '../logic/loans'
import { usePlaces } from '../table/usePlaces'
import type { ActionSender } from '../turn/useAction'
import { paidEach } from './pages'
import { NewMark } from './NewMark'
import styles from './Page.module.css'
import { PriceChart } from './PriceChart'
import { Trade } from './Trade'
import { useSaid } from './useSaid'

interface Props extends ActionSender { company: Listing; state: GameState; me: Player; open: boolean; fresh?: boolean; /** What stands after it all where there is no page beside this one. */ more?: ReactNode }

/** One company: its price at each report, the latest with the figures behind it, and buying or selling, which stays in view. */
export function CompanyReport({ company, state, me, open, act, busy, fresh, more }: Props) {
  const report = latest(company)
  const listed = usePlaces().places.form === 'laptop' // at the left, with how the price has moved
  const stake = stakeIn(me, company.id)
  const earlier = company.reports.slice(0, -1).reverse()
  return (
    <article className={styles.page} aria-label={company.name}>
      <div className={styles.told}>
        <header className={styles.header}>
          <h2>{company.name}</h2>
          <p className={styles.price}>{money(company.price)}</p>
          <p className={listed ? text.hidden : styles.beside}>a share{priceMove(company)}.{fresh && !listed && <NewMark />}</p>
        </header>
        <PriceChart prices={company.reports.map(({ price }) => price)} paid={stake && paidEach(stake)} />
        <div>
          <p className={styles.headline}>{report.title}</p>
          <p>{report.body}</p>
        </div>
        <Facts report={report} />
        {stake && <p>{stakeLine(stake, company.price)}</p>}
        <p className={stake ? styles.quiet : undefined}>{company.about}</p>
        {earlier.length > 0 && <Earlier reports={earlier} />}
        {more}
      </div>
      <Market company={company} state={state} me={me} open={open} act={act} busy={busy} />
    </article>
  )
}

const Facts = ({ report }: { report: Report }) => (
  <dl className={styles.facts}>
    {figures(report).map(({ label, value, explain }) => <div key={label}><dt>{label}{explain && <Explain about={label}>{explain}</Explain>}</dt><dd>{value}</dd></div>)}
  </dl>
)

const Earlier = ({ reports }: { reports: Report[] }) => (
  <details className={styles.earlier}>
    <summary>Earlier reports ({reports.length})</summary>
    <ul>
      {reports.map((past, i) => (
        <li key={reports.length - i}>
          <strong>{past.title}, {money(past.price)} a share</strong>
          <span>{figures(past).map(({ label, value }) => `${label}: ${value.toLowerCase()}`).join('. ')}.</span>
        </li>
      ))}
    </ul>
  </details>
)

/** The foot of the page: cash, and what may be done with it here. */
function Market({ company, state, me, open, act, busy }: Props) {
  const [asked, setAsked] = useState<Asked>()
  const error = useGame((game) => game.error) // which is otherwise said on the board, behind this
  const stake = stakeIn(me, company.id)
  const held = stake?.qty ?? 0
  const max = mostShares(me, company)
  const done = asked ? tradeNews(asked, company.name, held) : null
  const said = useSaid(done)
  // In The Good Life the market pays what a quick sale does, and the Ministry has its part of it. In The Grind there is no tax on a sale.
  const saleOf = (qty: number) => (stake && me.taxes ? quickSale(stake, qty, me.taxes) : undefined)
  const trade = (verb: Asked['verb'], qty: number) => {
    setAsked({ verb, qty, price: company.price, held, tax: verb === 'Sell' ? saleOf(qty)?.tax : 0 })
    act({ type: verb === 'Buy' ? 'invest' : 'divest', companyId: company.id, qty, price: company.price, held })
  }
  const shared = { name: company.name, price: company.price, busy }
  const full = isFullStake(me, company)
  return (
    <section className={styles.foot} aria-label={`Buy or sell ${company.name}`}>
      <div className={styles.cash}>
        <p>Cash <b>{money(me.cash)}</b></p>
        {open && !full && max > 0 && lendersOpen(state, me) && <BorrowLink me={me} busy={busy} />}
      </div>
      <p ref={said} role="status" tabIndex={-1} className={done ? styles.done : text.hidden}>{done}</p>
      {asked && !done && error && <p role="alert" className={styles.done}>{error}</p>}
      {!open && <p>{marketShut(state, me)}</p>}
      {open && stake && <Trade key="sell" verb="Sell" {...shared} max={held} start={held} onTrade={(qty) => trade('Sell', qty)} saleOf={saleOf} abroad={me.taxes?.abroad} />}
      {open && full && <p>You can hold up to one payday's worth of each company out here, and you do.</p>}
      {open && !full && max > 0 && <Trade key="buy" verb="Buy" {...shared} max={max} start={Math.max(1, Math.floor(max / 4))} onTrade={(qty) => trade('Buy', qty)} />}
      {open && !full && max === 0 && (
        <>
          <CashCheck price={company.price} me={me} />
          <Purchase even price={company.price} label="Buy a share" onBuy={() => trade('Buy', 1)} state={state} me={me} act={act} busy={busy} />
        </>
      )}
    </section>
  )
}
