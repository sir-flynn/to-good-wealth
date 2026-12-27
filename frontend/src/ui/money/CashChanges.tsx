import type { CashMove } from '../../net/protocol'
import { Column } from '../common/Column'
import { signedMoney } from '../logic/signedMoney'
import styles from './Lines.module.css'

/** Where the money came from and went, newest first. */
export function CashChanges({ moves }: { moves: CashMove[] }) {
  return (
    <Column title="Latest changes to your cash">
      <ul>
        {moves.toReversed().map(({ change, why }, i) => (
          <li key={moves.length - i} className={styles.line}>
            <p className={styles.main}><span>{why}</span><span className={styles.amount}>{signedMoney(change)}</span></p>
          </li>
        ))}
      </ul>
    </Column>
  )
}
