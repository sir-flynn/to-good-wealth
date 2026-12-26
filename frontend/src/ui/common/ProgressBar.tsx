import styles from './ProgressBar.module.css'

interface Props { value: number; label: string }

export function ProgressBar({ value, label }: Props) {
  const percent = Math.floor(value * 100)
  return (
    <span className={styles.track} role="img" aria-label={`${label}: ${percent}%`}>
      <span className={styles.fill} style={{ width: `${value * 100}%` }} />
    </span>
  )
}
