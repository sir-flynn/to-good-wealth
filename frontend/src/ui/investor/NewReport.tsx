import text from '../common/text.module.css'
import styles from './NewReport.module.css'

/** A small light for a report nobody has read yet. It never moves or makes a sound. */
export const NewReport = () => (
  <>
    <span className={styles.dot} aria-hidden="true" />
    <span className={text.hidden}>, with a new report</span>
  </>
)
