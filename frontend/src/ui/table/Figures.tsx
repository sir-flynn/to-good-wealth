import styles from './Figures.module.css'

export interface Figure { value: string; what: string }

/** The figure that decides, and one beside it: what it takes now, and what it does each month. */
export function Figures({ first, second }: { first: Figure; second?: Figure }) {
  return (
    <p className={styles.figures}>
      <span><b className={styles.first}>{first.value}</b><span className={`${styles.what} ${styles.now}`}>{first.what}</span></span>
      {second && <span className={styles.beside}><b className={styles.second}>{second.value}</b><span className={styles.what}>{second.what}</span></span>}
    </p>
  )
}
