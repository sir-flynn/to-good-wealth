import { money } from '../../net/money'
import type { GameState, Player } from '../../net/protocol'
import { Explain } from '../common/Explain'
import text from '../common/text.module.css'
import { balanceSheet, type SheetLine } from '../logic/balanceSheet'
import styles from './BalanceSheet.module.css'

interface SideProps { title: string; explain: string; lines: SheetLine[]; sum: string; total: number; empty: string }

function Side({ title, explain, lines, sum, total, empty }: SideProps) {
  return (
    <section className={styles.side}>
      <h3 className={styles.heading}>{title}<Explain about={title}>{explain}</Explain></h3>
      {lines.length === 0 && <p className={text.quiet}>{empty}</p>}
      <ul>
        {lines.map(({ id, label, detail, value }) => (
          <li key={id} className={styles.line}>
            <span>
              {label}
              {detail && <span className={text.quiet}>{detail}</span>}
            </span>
            <span className={styles.amount}>{money(value)}</span>
          </li>
        ))}
      </ul>
      <p className={styles.total}><span>{sum}</span><span className={styles.amount}>{money(total)}</span></p>
    </section>
  )
}

/** What the player owns, what they owe, and the difference. */
export function BalanceSheet({ state, me }: { state: GameState; me: Player }) {
  const { assets, debts, owned, owed, netWorth } = balanceSheet(state, me)
  return (
    <div className={styles.sheet}>
      <Side
        title="Assets"
        explain="What you own. Property and businesses are listed at what similar ones sell for, companies that publish reports at today's share price, and other shares at the price you paid. A buyer may offer more or less."
        lines={assets}
        sum="Total owned"
        total={owned}
        empty=""
      />
      <Side
        title="Liabilities"
        explain="What you owe. A mortgage is paid off out of the sale price when you sell. Other loans cost you a payment every month until you clear them."
        lines={debts}
        sum="Total owed"
        total={owed}
        empty="You owe nothing."
      />
      <p className={styles.worth}>
        <span>Net worth<Explain about="Net worth">What would be left if you sold everything at the values above and cleared every debt. Assets minus liabilities.</Explain></span>
        <span className={text.figure}>{money(netWorth)}</span>
      </p>
    </div>
  )
}
