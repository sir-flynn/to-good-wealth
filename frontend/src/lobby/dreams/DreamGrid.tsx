import { useId } from 'react'
import type { Dream, DreamId, Player } from '../../net/protocol'
import { listOf } from '../../ui/logic/words'
import styles from './DreamGrid.module.css'
import { DreamPicture } from './DreamPicture'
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
                pickedBy={others.filter((player) => player.dreamId === dream.id)}
                onPick={() => onPick(dream.id)}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

interface CellProps { dream: Dream; group: string; checked: boolean; pickedBy: Player[]; onPick: () => void }

function DreamCell({ dream, group, checked, pickedBy, onPick }: CellProps) {
  const names = pickedBy.length > 0 ? `chosen by ${listOf(pickedBy.map((player) => player.name))}` : ''
  return (
    <label className={styles.cell} title={names && `${dream.name}, ${names}`}>
      <input
        type="radio"
        name={group}
        className={styles.input}
        aria-label={names ? `${dream.name}, ${names}` : dream.name}
        checked={checked}
        onChange={onPick}
      />
      <span className={styles.frame}>
        <DreamPicture dreamId={dream.id} lazy />
        {names && (
          <span className={styles.pickedBy}>
            {pickedBy.map((player) => <span key={player.id} style={{ background: player.colour }} />)}
          </span>
        )}
      </span>
      <span className={styles.name}>{dream.name}</span>
    </label>
  )
}
