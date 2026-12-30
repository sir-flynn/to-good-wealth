import { money } from '../../net/money'
import type { Player } from '../../net/protocol'
import text from '../common/text.module.css'

const LATER = 'Once you have the rest and the stamps, you can buy it at the start of any turn, wherever you are.'

/** On the player's own dream: what putting money down would do or, once it is down, what is left to do. */
export function ReserveNote({ reserve, me: { reserved } }: { reserve?: number; me: Player }) {
  if (reserve) return <p className={text.body}>You can reserve it. Put down {money(reserve)} now, and it comes off the price. {LATER}</p>
  return reserved ? <p className={text.body}><strong className={text.note}>Reserved, with {money(reserved)} put down.</strong> {LATER}</p> : null
}
