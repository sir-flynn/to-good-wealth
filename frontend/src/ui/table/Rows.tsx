import { Explain } from '../common/Explain'
import type { Fact } from '../common/FactList'
import styles from './Rows.module.css'

/** Up to seven facts, none of them marked, as which one matters is for the player to say. */
export function Rows({ rows }: { rows: Fact[] }) {
  return (
    <dl className={styles.rows}>
      {rows.map(({ label, value, strong, explain }) => (
        <div key={label} className={strong ? styles.total : undefined}>
          <dt>{label}{explain && <Explain about={label}>{explain}</Explain>}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  )
}
