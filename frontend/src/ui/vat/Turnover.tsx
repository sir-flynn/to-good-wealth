import { money } from '../../net/money'
import type { Player } from '../../net/protocol'
import { Explain } from '../common/Explain'
import { ProgressBar } from '../common/ProgressBar'
import text from '../common/text.module.css'
import { VAT_EXPLAINED, vatStanding } from '../logic/vat'
import styles from './Turnover.module.css'

/** What all of a player's businesses take in, against the line past which they have to register for VAT. */
export function Turnover({ me: { vat } }: { me: Player }) {
  if (!vat) return null
  const { turnover, line, registered } = vat
  return (
    <div className={styles.turnover}>
      <p className={styles.line}>
        <span>Turnover a year<Explain about="turnover">{VAT_EXPLAINED}</Explain></span>
        <span>{registered ? money(turnover) : `${money(turnover)} of ${money(line)}`}</span>
      </p>
      {!registered && <ProgressBar value={Math.min(1, turnover / line)} label="Of the line for VAT" />}
      <p className={text.quiet}>{vatStanding(vat)}</p>
    </div>
  )
}
