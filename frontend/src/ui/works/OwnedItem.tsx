import { money } from '../../net/money'
import type { Holding } from '../../net/protocol'
import { Button } from '../common/Button'
import text from '../common/text.module.css'
import type { SheetLine } from '../logic/balanceSheet'
import { conditionOf, manageName, saleShut } from '../logic/owning'
import { Entry } from '../money/Entry'
import styles from './Owned.module.css'

interface Props { holding: Holding; line: SheetLine; /** Whether this is the moment for it. */ open: boolean; onManage: () => void }

/** One thing a player owns: its worth, what it pays, the state it is in, and the way to do something about it. */
export function OwnedItem({ holding, line: { label, detail, value }, open, onManage }: Props) {
  const manage = open && manageName(holding)
  const unsold = open && saleShut(holding)
  const conditions = conditionOf(holding)
  return (
    <Entry
      stacked
      picture={holding.kind}
      label={label}
      figure={money(value)}
      detail={detail}
      action={manage && <Button aria-haspopup="dialog" aria-label={`${manage}: ${label}`} onClick={onManage}>{manage}</Button>}
    >
      {(conditions.length > 0 || unsold) && (
        <>
          {conditions.map((condition) => <p key={condition} className={styles.condition}>{condition}</p>)}
          {unsold && <p className={text.quiet}>{unsold}</p>}
        </>
      )}
    </Entry>
  )
}
