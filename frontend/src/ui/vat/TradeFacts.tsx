import { money } from '../../net/money'
import type { Card, Player } from '../../net/protocol'
import { FactList } from '../common/FactList'
import { CUSTOMERS, VAT_EXPLAINED } from '../logic/vat'

/** What a business takes in and from whom, on the card that offers it or offers to grow it. */
export function TradeFacts({ card: { trade, taken, kind }, me: { vat }, mine }: { card: Card; me: Player; mine: boolean }) {
  if (!trade) return null
  const { turnover, customers, total = turnover, takes = 0 } = trade
  const { name, means } = CUSTOMERS[customers]
  const open = mine && !taken
  const pretending = Boolean(vat?.late || vat?.split)
  const told = takes > 0 || (kind === 'business' && Boolean(pretending || vat?.registered)) // or its absence would say that a business keeps nothing
  return (
    <FactList
      facts={[
        { label: 'Turnover a year', value: money(turnover), explain: VAT_EXPLAINED },
        { label: 'Customers', value: name, explain: means },
        ...(open && !vat?.registered && total > turnover ? [{ label: 'With your other businesses', value: money(total) }] : []),
        ...(open && told ? [{ label: pretending ? 'VAT in that, which is not yours' : 'VAT would take', value: `${money(takes)} a month` }] : []),
      ]}
    />
  )
}

/** That saying yes would mean registering for VAT, for somebody who is not past that line already. */
export function PastTheLine({ card: { trade, taken }, me: { vat } }: { card: Card; me: Player }) {
  const line = vat?.line ?? 0
  const past = vat?.late || vat?.split || vat?.registered
  if (!trade || taken || past || line <= 0 || (trade.total ?? trade.turnover) <= line) return null
  return <p>That would take you past {money(line)} a year, where you have to register for VAT.</p>
}
