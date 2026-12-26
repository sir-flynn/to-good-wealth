import { useState } from 'react'
import type { DreamId } from '../../net/protocol'
import { Icon } from '../../ui/common/Icon'
import styles from './DreamPicture.module.css'

/** A picture of the dream, or its icon where there is no picture. */
export function DreamPicture({ dreamId, lazy = false }: { dreamId: DreamId; lazy?: boolean }) {
  const [missing, setMissing] = useState<DreamId | null>(null)
  return (
    <span className={styles.picture}>
      {missing === dreamId ? <Icon name="kind:dream" size={30} /> : (
        <img src={`/dreams/${dreamId}.webp`} alt="" width={640} height={400} loading={lazy ? 'lazy' : 'eager'} decoding="async" onError={() => setMissing(dreamId)} />
      )}
    </span>
  )
}
