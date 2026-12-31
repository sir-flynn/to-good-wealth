import { PENNANTS } from './pennants'
import styles from './Pennant.module.css'

/** The pennant of an invented country, with its picture named for anybody who cannot see it. */
export function Pennant({ country, size = 26 }: { country: string; size?: number }) {
  const pennant = PENNANTS[country]
  if (!pennant) return null
  return (
    <svg className={styles.pennant} role="img" aria-label={`The pennant of ${country}: ${pennant.about}.`} viewBox="8 8 88 88" width={size} height={size}>
      <path d="M18 12 V94" stroke="currentColor" strokeWidth="6" />
      <path d="M22 14 H92 L78 44 L92 74 H22 Z" fill={pennant.cloth} />
      <path d={pennant.mark} fill="#2A1A2E" fillRule="evenodd" />
    </svg>
  )
}
