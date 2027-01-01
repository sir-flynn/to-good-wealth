import { useState } from 'react'
import type { Dream } from '../../net/protocol'
import styles from './WonDream.module.css'

/** The winner's dream as a small picture on the table, with the brass corner of one that has been bought. */
export function WonDream({ dream, whose }: { dream: Dream; whose: string }) {
  const [missing, setMissing] = useState(false)
  if (missing) return null
  return (
    <figure className={styles.dream} data-on="paper">
      <img src={`/dreams/${dream.id}.webp`} alt={dream.name} decoding="async" onError={() => setMissing(true)} />
      <figcaption>{whose}</figcaption>
    </figure>
  )
}
