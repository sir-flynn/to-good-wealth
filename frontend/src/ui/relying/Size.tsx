import styles from './Size.module.css'

const BIGGEST = [1, 2, 3]

/** How big a problem would be, as three squares. The word for it always stands beside them. */
export const Size = ({ size }: { size: number }) => (
  <span className={styles.size} aria-hidden="true">
    {BIGGEST.map((n) => <span key={n} className={n <= size ? styles.full : undefined} />)}
  </span>
)
