import styles from './Tag.module.css'

/** The colour of a player as it stands in a list on paper, edged so that a pale one is not lost. */
export const Tag = ({ colour = 'var(--mauve)' }: { colour?: string }) => <span className={styles.tag} style={{ background: colour }} />
