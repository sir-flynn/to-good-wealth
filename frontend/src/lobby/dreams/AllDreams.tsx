import { Opened } from '../../ui/table/Opened'
import styles from './AllDreams.module.css'
import { Place, Words } from './ChosenDream'
import { DreamGrid } from './DreamGrid'
import { DreamPicture } from './DreamPicture'
import { DreamTerms } from './DreamTerms'
import type { DreamChoice } from './useDreamChoice'

/** Every dream there is, by the kind of life it is, with all that is known of the chosen one beside them. Choosing is enough: nothing has to be pressed after it. */
export function AllDreams({ choice: { dreams, dream, shown, others, pick }, onClose }: { choice: DreamChoice; onClose: () => void }) {
  return (
    <Opened title={`${dreams.length} dreams`} closes="Back to your choices" onClose={onClose}>
      <div className={styles.all}>
        {dream && (
          <div className={styles.chosen} aria-live="polite">
            <div className={styles.picture}><DreamPicture dreamId={dream.id} /></div>
            <div className={styles.head}>
              <h2 className={styles.name}>{dream.name}</h2>
              <Place dream={dream} others={others} className={styles.place} />
              <DreamTerms dream={dream} />
            </div>
            <div className={styles.words}>
              <Words dream={dream} />
              {dream.brings && <p><strong>What it brings.</strong> {dream.brings}</p>}
            </div>
          </div>
        )}
        <DreamGrid dreams={dreams} chosen={shown} others={others} onPick={pick} />
      </div>
    </Opened>
  )
}
