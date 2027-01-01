import type { CashMove } from '../../net/protocol'
import { signedMoney } from '../logic/signedMoney'
import styles from './CashChanges.module.css'
import { Part } from '../table/Pages'

/** Where the money came from and went, newest first. */
export const CashChanges = ({ moves }: { moves: CashMove[] }) => (
  <Part title="Latest changes to your cash">
    <ul className={styles.moves}>
      {moves.toReversed().map(({ change, why }, i) => <li key={moves.length - i}><span>{why}</span> <b>{signedMoney(change)}</b></li>)}
    </ul>
  </Part>
)
