import { money } from '../../net/money'
import type { Player } from '../../net/protocol'
import text from '../common/text.module.css'
import { vatStanding } from '../logic/vat'

const WORTH_SAYING = 0.5 // of the way to the line

/** The same as Turnover in one line, where there is no room for the gauge, once there is something to think about. */
export function TurnoverLine({ me: { vat } }: { me: Player }) {
  if (!vat || vat.registered || vat.turnover < vat.line * WORTH_SAYING) return null
  return <p className={text.quiet}>Turnover: {money(vat.turnover)} a year. {vatStanding(vat)}</p>
}
