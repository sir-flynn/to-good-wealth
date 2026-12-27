import styles from './ProgressBar.module.css'

interface Props { value: number; label: string; /** A player's colour, where bars belong to different people. */ colour?: string }

export function ProgressBar({ value, label, colour }: Props) {
  const percent = Math.floor(value * 100)
  return (
    <span className={styles.track} role="img" aria-label={`${label}: ${percent}%`}>
      <span className={styles.fill} style={{ width: `${value * 100}%`, background: colour }} />
    </span>
  )
}
