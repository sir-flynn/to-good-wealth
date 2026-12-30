import type { Holding } from '../../net/protocol'
import { Button } from '../common/Button'
import text from '../common/text.module.css'
import type { SheetLine } from '../logic/balanceSheet'
import { conditionOf, manageName, saleShut } from '../logic/owning'
import { Line } from '../money/Lines'
import styles from './Owned.module.css'

interface Props { holding: Holding; line: SheetLine; /** Whether this is the moment for it. */ open: boolean; onManage: () => void }

/** One thing a player owns: its worth, what it pays, the state it is in, and the way to do something about it. */
export function OwnedItem({ holding, line: { label, detail, value }, open, onManage }: Props) {
  const manage = open && manageName(holding)
  const unsold = open && saleShut(holding)
  return (
    <Line label={label} detail={detail} value={value}>
      {conditionOf(holding).map((condition) => <p key={condition} className={styles.condition}>{condition}</p>)}
      {unsold && <p className={`${text.quiet} ${styles.small}`}>{unsold}</p>}
      {manage && <Button className={styles.manage} aria-haspopup="dialog" aria-label={`${manage}: ${label}`} onClick={onManage}>{manage}</Button>}
    </Line>
  )
}
