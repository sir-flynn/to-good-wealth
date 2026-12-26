import { Explain } from './Explain'
import styles from './FactList.module.css'

export interface Fact { label: string; value: string; strong?: boolean; explain?: string }

export function FactList({ facts }: { facts: Fact[] }) {
  return (
    <dl className={styles.list}>
      {facts.map(({ label, value, strong, explain }) => (
        <div key={label} className={strong ? styles.strong : undefined}>
          <dt>{label}{explain && <Explain about={label}>{explain}</Explain>}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  )
}
