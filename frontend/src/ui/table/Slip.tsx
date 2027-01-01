import type { Slip as News } from '../logic/slips'
import styles from './Slip.module.css'
import { usePlaces } from './usePlaces'

/** What is new, sticking out from behind a thing or a place card. Its whole words are in the name of whatever it stands on, so nobody hears them twice. */
export function Slip({ slip, more }: { slip: News; more?: string | null }) {
  const { form } = usePlaces().places
  return (
    <span data-slip className={styles.slip} data-on="paper" aria-hidden="true">
      {slip.mark && <i className={styles.mark} />}
      <span className={styles.told}>
        <span className={`${styles.words} ${more ? styles.one : ''}`}>{form === 'laptop' ? slip.laptop : slip.phone}</span>
        {form === 'laptop' && more && <span className={styles.more}>{more}</span>}
      </span>
    </span>
  )
}

/** The square for what has not been opened yet, where a slip has no room. */
export const Mark = () => <i className={`${styles.mark} ${styles.alone}`} aria-hidden="true" />
