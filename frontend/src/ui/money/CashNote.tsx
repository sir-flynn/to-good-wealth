import type { Player } from '../../net/protocol'
import { latestChange } from '../logic/cash'
import { signedMoney } from '../logic/signedMoney'
import styles from './CashNote.module.css'

/** The latest change in a player's cash and what it was for. The rest are in the balance sheet. */
export function CashNote({ me }: { me: Player }) {
  const last = latestChange(me.cashMoves)
  return last && <span className={styles.note}><b>{signedMoney(last.change)}</b> {last.why}</span>
}
