import { useId } from 'react'
import { money } from '../../net/money'
import type { Month, MonthPart } from '../../net/protocol'
import styles from './InAndOut.module.css'

/** What a deal brings in beside what it takes out. Every deal has it, good or bad, in the same words, colours and order, and nothing here adds it up. */
export function InAndOut({ month, period }: { month: Month; period: string }) {
  return (
    <div className={styles.month}>
      <Side name="In" period={period} parts={month.in} />
      <Side name="Out" period={period} parts={month.out} />
    </div>
  )
}

function Side({ name, period, parts }: { name: string; period: string; parts: MonthPart[] }) {
  const id = useId()
  return (
    <div role="group" aria-labelledby={id}>
      <p id={id}>{name}<span> each {period}</span></p>
      <dl>{parts.map((part) => <Row key={part.name} {...part} />)}</dl>
    </div>
  )
}

/** One sum by its name. */
export const Row = ({ name, amount }: MonthPart) => <div className={styles.row}><dt>{name}</dt><dd>{money(amount)}</dd></div>
