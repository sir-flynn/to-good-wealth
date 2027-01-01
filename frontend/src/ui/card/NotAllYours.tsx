import { money } from '../../net/money'
import type { Card, Player } from '../../net/protocol'
import { Explain } from '../common/Explain'
import text from '../common/text.module.css'
import { lost } from '../logic/haggling'

const TAX = 'The Ministry taxes what property and businesses leave you, after their costs. Each time a return is due, the first £1,000 is free, and it takes 20% of the rest, or 40% in the best paid jobs. It comes by letter, and not out of your payday.'

/** What else there is to take off before the sum for a deal is right: tax, which comes later and on every one, and VAT that somebody has yet to own up to. */
export function NotAllYours({ card, me: { ring, vat } }: { card: Card; me: Player }) {
  if (ring !== 'inner' || card.taken || lost(card)) return null
  const unpaid = vat?.late || vat?.split ? card.trade?.takes ?? 0 : 0
  return (
    <p className={text.quiet}>
      These figures are before tax.<Explain about="the tax on it">{TAX}</Explain>
      {unpaid > 0 && ` ${money(unpaid)} of what it brings in is VAT, which is not yours.`}
    </p>
  )
}
