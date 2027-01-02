import styles from './Figures.module.css'

export interface Figure { value: string; what: string }

/** How many letters both sums together may have to fit beside each other on the narrowest cards, and how many if they are smaller. */
const [USUAL, MOST] = [17, 20]

/** The figure that decides, and one beside it: what it takes now, and what it does each month. */
export function Figures({ first, second }: { first: Figure; second?: Figure }) {
  const letters = first.value.length + (second?.value.length ?? 0)
  return (
    <p className={`${styles.figures} ${letters > MOST ? styles.long : letters > USUAL ? styles.close : ''}`}>
      <span><b className={styles.first}>{first.value}</b><span className={`${styles.what} ${styles.now}`}>{first.what}</span></span>
      {second && <span className={styles.beside}><b className={styles.second}>{second.value}</b><span className={styles.what}>{second.what}</span></span>}
    </p>
  )
}
