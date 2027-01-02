import { useId, useState, useSyncExternalStore } from 'react'
import { Button } from '../../ui/common/Button'
import { AllDreams } from './AllDreams'
import { DreamCell } from './DreamCell'
import styles from './DreamRow.module.css'
import { rowOf } from './row'
import type { DreamChoice } from './useDreamChoice'

/** How many fit with the longest word of a name on one line, by the width of the window. Phones have them in rows of three. */
const room = () => (innerWidth >= 1366 && innerHeight >= 560 && innerHeight < innerWidth ? 8 : innerWidth >= 1280 || innerWidth < 960 || innerHeight < 560 || innerHeight >= innerWidth ? 6 : 5)
const onResize = (change: () => void) => {
  addEventListener('resize', change)
  return () => removeEventListener('resize', change)
}

/** A few dreams beneath the chosen one, and the way to all of them. */
export function DreamRow({ choice }: { choice: DreamChoice }) {
  const id = useId()
  const count = useSyncExternalStore(onResize, room)
  const [open, setOpen] = useState(false)
  const { dreams, shown, others, pick } = choice
  return (
    <div className={styles.row}>
      <div className={styles.head}>
        <h2 id={id} className={styles.title}>{dreams.length} dreams</h2>
        <Button className={styles.all} aria-haspopup="dialog" onClick={() => setOpen(true)}>See them all</Button>
      </div>
      <div role="radiogroup" aria-labelledby={id} className={styles.cells}>
        {rowOf(dreams, shown, others.map(({ dreamId }) => dreamId), count).map((dream) => (
          <DreamCell key={dream.id} dream={dream} group={`${id}-dream`} checked={dream.id === shown} others={others} onPick={() => pick(dream.id)} />
        ))}
      </div>
      {open && <AllDreams choice={choice} onClose={() => setOpen(false)} />}
    </div>
  )
}
