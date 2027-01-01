import styles from './Swatch.module.css'

/** The colour of a player's piece on the board. The edge is for a bright background, where a pale piece would be lost. */
export function Swatch({ colour, edged }: { colour: string; edged?: boolean }) {
  return <span className={`${styles.swatch} ${edged ? styles.edged : ''} ${colour === 'transparent' ? styles.none : ''}`} style={{ background: colour }} />
}
