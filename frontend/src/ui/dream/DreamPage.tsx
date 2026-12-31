import type { Dream, DreamLife } from '../../net/protocol'
import { SeeWhere } from '../../scene/world/SeeWhere'
import { Column, Columns } from '../common/Column'
import text from '../common/text.module.css'
import { deedGain, dreamSum, soonWords } from '../logic/dreamLife'
import styles from './DreamPage.module.css'

/** What a dream has done for whoever has it, and what is still to come. */
export function DreamPage({ dream, life, onGo }: { dream: Dream; life: DreamLife; /** They set off for where it really is. */ onGo?: () => void }) {
  const sum = dreamSum(life)
  return (
    <Columns>
      <Column title="What it has done">
        <p className={text.body}>{dream.brings}</p>
        {sum && <p className={text.note}>{sum}</p>}
        {life.did.length > 0 ? (
          <ul className={styles.list}>
            {life.did.toReversed().map((deed, i) => (
              <li key={`${deed.turn}-${i}`}>{deed.text}{deedGain(deed) && <span className={styles.gain}>{deedGain(deed)}</span>}</li>
            ))}
          </ul>
        ) : <p className={text.quiet}>Nothing yet. Give it a payday or two.</p>}
        <SeeWhere placeId={dream.id} onGo={onGo} />
      </Column>
      <Column title="What is to come">
        {life.soon.length > 0 ? (
          <ul className={styles.list}>
            {life.soon.map((soon, i) => (
              <li key={`${soon.text}-${i}`}>{soon.text}{soonWords(soon) && <span className={styles.gain}>{soonWords(soon)}</span>}</li>
            ))}
          </ul>
        ) : <p className={text.quiet}>It has nothing more up its sleeve. It is still yours.</p>}
      </Column>
    </Columns>
  )
}
