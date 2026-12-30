import type { Player } from '../../net/protocol'
import text from '../common/text.module.css'

/** How a registration for VAT turned out, until its reader rolls. */
export function VATNews({ me: { vat } }: { me: Player }) {
  if (!vat?.news) return null
  return (
    <div>
      <p className={text.note}>{vat.news.title}</p>
      <p className={text.body}>{vat.news.body}</p>
    </div>
  )
}
