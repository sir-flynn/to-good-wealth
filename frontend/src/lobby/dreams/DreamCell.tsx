import type { Dream, Player } from '../../net/protocol'
import { listOf } from '../../ui/logic/words'
import styles from './DreamCell.module.css'
import { DreamPicture } from './DreamPicture'

interface Props { dream: Dream; group: string; checked: boolean; others: Player[]; onPick: () => void }

/** One dream to choose, with whoever else is saving for it. */
export function DreamCell({ dream, group, checked, others, onPick }: Props) {
  const pickedBy = others.filter((player) => player.dreamId === dream.id)
  const names = pickedBy.length > 0 ? `chosen by ${listOf(pickedBy.map((player) => player.name))}` : ''
  const called = names ? `${dream.name}, ${names}` : dream.name
  return (
    <label className={styles.cell} title={names && called} data-on="paper">
      <input type="radio" name={group} className={styles.input} aria-label={called} checked={checked} onChange={onPick} />
      <span className={styles.frame}>
        <DreamPicture dreamId={dream.id} lazy />
        {names && <span className={styles.pickedBy}>{pickedBy.map((player) => <span key={player.id} style={{ background: player.colour }} />)}</span>}
      </span>
      <span className={styles.name}>{dream.name}</span>
      {names && <span className={styles.by} aria-hidden="true">{pickedBy.length === 1 ? pickedBy[0].name : `${pickedBy.length} others`}</span>}
    </label>
  )
}
