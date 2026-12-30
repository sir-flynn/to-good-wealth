import { money } from '../../net/money'
import type { Card, Player } from '../../net/protocol'
import { FactList } from '../common/FactList'
import text from '../common/text.module.css'
import { CUSTOMERS, VAT_EXPLAINED } from '../logic/vat'

/** What a business takes in and from whom, on the card that offers it or offers to grow it. */
export function TradeFacts({ card: { trade, taken }, me: { vat }, mine }: { card: Card; me: Player; mine: boolean }) {
  if (!trade) return null
  const { turnover, customers, total = turnover, takes = 0 } = trade
  const { name, means } = CUSTOMERS[customers]
  const open = mine && !taken
  const pretending = Boolean(vat?.late || vat?.split)
  const past = pretending || Boolean(vat?.registered) // the line, so there is nothing to warn them of
  const line = vat?.line ?? 0
  return (
    <>
      <FactList
        facts={[
          { label: 'Turnover a year', value: money(turnover), explain: VAT_EXPLAINED },
          { label: 'Customers', value: name, explain: means },
          ...(open && !vat?.registered && total > turnover ? [{ label: 'With your other businesses', value: money(total) }] : []),
          ...(open && takes > 0 ? [{ label: pretending ? 'VAT in that, which is not yours' : 'VAT would take', value: `${money(takes)} a month` }] : []),
        ]}
      />
      {open && !past && line > 0 && total > line && <p className={text.quiet}>That would take you past {money(line)} a year, where you have to register for VAT.</p>}
    </>
  )
}
