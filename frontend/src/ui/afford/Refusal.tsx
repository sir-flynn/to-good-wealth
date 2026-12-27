import { money } from '../../net/money'
import type { Player } from '../../net/protocol'
import { Explain } from '../common/Explain'
import { refusal } from '../logic/affording'
import { useOpenPanel } from '../panels'
import styles from './Refusal.module.css'

/** What the bank would lend instead, why no more, and the way to whatever would change that. The reasons fold away where height is short. */
export function Refusal({ me }: { me: Player }) {
  const open = useOpenPanel()
  if (me.ring === 'outer') return 'There are no loans in The Good Life.'
  const { limit, why } = refusal(me)
  return (
    <>
      <button type="button" className={styles.loans} aria-haspopup="dialog" onClick={() => open('borrowing')}>
        {limit > 0 ? `The bank lends ${money(limit)} at most` : 'The bank cannot lend you more'}
      </button>
      <span className={styles.told}>. {why}</span>
      <span className={styles.folded}><Explain about="the bank's limit">{why}</Explain></span>
    </>
  )
}
