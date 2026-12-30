import { money } from '../../net/money'
import type { Player } from '../../net/protocol'
import text from '../common/text.module.css'
import { hasTax, whenDue } from '../logic/tax'

/** The same as TaxToCome in one line, where there is no room for the switch. That is under Money and loans. */
export function TaxLine({ me: { ministry } }: { me: Player }) {
  if (!ministry || !hasTax(ministry)) return null
  return <p className={text.quiet}>Tax to come: {money(ministry.toCome)}, {whenDue(ministry)}.{ministry.pot > 0 && ` You have set ${money(ministry.pot)} aside.`}</p>
}
