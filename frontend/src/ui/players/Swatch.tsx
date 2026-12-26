import styles from './Swatch.module.css'

/** The colour of a player's piece on the board. */
export function Swatch({ colour }: { colour: string }) {
  return <span className={styles.swatch} style={{ background: colour }} />
}
