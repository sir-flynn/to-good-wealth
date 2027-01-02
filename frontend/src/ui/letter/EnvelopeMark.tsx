import { BROWN, Envelope } from './envelope'
import styles from './EnvelopeMark.module.css'

/** The small mark of the Ministry, for lists and notices. The words beside it say whose it is. */
export const EnvelopeMark = () => <svg className={styles.mark} viewBox="50 74 140 98" aria-hidden="true"><Envelope inks={BROWN} /></svg>
