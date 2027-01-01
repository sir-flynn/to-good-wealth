import styles from './Confetti.module.css'

const PAPERS = 26 // pieces of it, spread evenly but not in step

/** Over the steps, once, for whoever has won. */
export const Confetti = ({ colour }: { colour?: string }) => (
  <div className={styles.confetti} aria-hidden="true">
    {Array.from({ length: PAPERS }, (_, i) => (
      <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${900 + ((i * 173) % 1400)}ms`, background: i % 3 === 0 ? 'var(--lamplight)' : i % 3 === 1 ? 'var(--plaster)' : colour }} />
    ))}
  </div>
)
