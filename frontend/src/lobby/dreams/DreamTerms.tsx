import { money } from '../../net/money'
import type { Dream } from '../../net/protocol'
import { dreamTerms } from '../../ui/logic/dreamTerms'
import styles from './DreamTerms.module.css'

/** What a dream takes, which is what counts, and what it is worth, which is only for show. */
export const DreamTerms = ({ dream }: { dream: Dream }) => (
  <p className={styles.terms}>
    <span className={styles.price}>{money(dream.price)} </span>
    <span className={styles.needs}>{dream.yearly ? 'set aside' : 'deposit'} and {dream.stamps} stamps</span>
    <span className={styles.value}>{dreamTerms(dream).value}</span>
  </p>
)
