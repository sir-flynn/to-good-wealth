import type { CrazeMinutes } from '../../net/protocol'
import styles from './Clock.module.css'

const EDGE = 40

/** The part of the hour that has been won, from the top. */
function won(minutes: CrazeMinutes): string {
  if (minutes >= 60) return `M50 ${50 - EDGE} a${EDGE} ${EDGE} 0 1 1 0 ${2 * EDGE} a${EDGE} ${EDGE} 0 1 1 0 ${-2 * EDGE} Z`
  return `M50 50 V${50 - EDGE} A${EDGE} ${EDGE} 0 0 1 ${minutes === 15 ? `${50 + EDGE} 50` : `50 ${50 + EDGE}`} Z`
}

/** A flat dial with the time won filled in. For good, it stands inside a second ring. What it says is always written beside it. */
export function Clock({ minutes, size }: { minutes: CrazeMinutes; size: number }) {
  return (
    <svg aria-hidden="true" viewBox="-10 -10 120 120" width={size} height={size} className={styles.dial}>
      <path d={won(minutes)} fill="currentColor" />
      <circle cx="50" cy="50" r={EDGE} fill="none" stroke="currentColor" strokeWidth="6" />
      {minutes === 120 && <circle cx="50" cy="50" r="54" fill="none" stroke="currentColor" strokeWidth="6" />}
    </svg>
  )
}
