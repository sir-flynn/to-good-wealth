import { money } from '../../net/money'
import { Icon } from '../common/Icon'
import styles from './CashAgainst.module.css'

interface Props { /** What they have, in words. */ has: string; have: number; need: number }

/** What somebody has against what is asked. The part they lack is hatched, and named. */
export function CashAgainst({ has, have, need }: Props) {
  const short = need - have
  const share = Math.min(1, Math.max(0, have / need))
  return (
    <div>
      <p className={styles.words}>
        <span>{has}</span>{' '}
        <strong className={short > 0 ? styles.short : styles.enough}>
          <Icon name={short > 0 ? 'close' : 'tick'} size={12} weight={14} />
          {short > 0 ? `${money(short)} short` : 'Enough now'}
        </strong>
      </p>
      <span aria-hidden="true" className={styles.bar}><span style={{ width: `${share * 100}%` }} /></span>
    </div>
  )
}
