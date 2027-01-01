import { useId } from 'react'
import type { Dream, DreamId, Player } from '../../net/protocol'
import { DreamCell } from './DreamCell'
import styles from './DreamGrid.module.css'
import { GROUPS } from './groups'

interface Props { dreams: Dream[]; chosen: DreamId; others: Player[]; onPick: (dreamId: DreamId) => void }

export function DreamGrid({ dreams, chosen, others, onPick }: Props) {
  const id = useId()
  return (
    <div className={styles.groups} role="radiogroup" aria-label="Dream">
      {GROUPS.map(({ title, ids }) => (
        <div key={title} role="group" aria-labelledby={`${id}-${title}`}>
          <p id={`${id}-${title}`} className={styles.title}>{title}</p>
          <div className={styles.cells}>
            {ids.flatMap((dreamId) => dreams.find((dream) => dream.id === dreamId) ?? []).map((dream) => (
              <DreamCell
                key={dream.id}
                dream={dream}
                group={`${id}-dream`}
                checked={dream.id === chosen}
                others={others}
                onPick={() => onPick(dream.id)}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
