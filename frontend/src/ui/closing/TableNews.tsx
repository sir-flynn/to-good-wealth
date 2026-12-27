import { Button } from '../common/Button'
import { ButtonRow } from '../common/ButtonRow'
import { Icon } from '../common/Icon'
import type { IconName } from '../common/icons'
import text from '../common/text.module.css'
import type { Fact } from '../logic/dreamNews'
import styles from './TableNews.module.css'

interface Props { title: string; subtitle?: string; icon: IconName; goal?: string; facts: Fact[]; busy?: boolean; onCarryOn: () => void }

/** Something that changes the game for everybody, which waits until this player has read it. */
export function TableNews({ title, subtitle, icon, goal, facts, busy, onCarryOn }: Props) {
  return (
    <>
      <header className={styles.won}>
        <div>
          <h2 className={text.title}>{title}</h2>
          <p>{subtitle}</p>
        </div>
        <span className={styles.icon}><Icon name={icon} size={36} /></span>
      </header>
      {goal && <p className={styles.goal}>{goal}</p>}
      <ul className={styles.facts}>
        {facts.map(({ figure, words }) => (
          <li key={words}><span className={`${text.figure} ${styles.figure}`}>{figure}</span><span>{words}</span></li>
        ))}
      </ul>
      <ButtonRow><Button primary cue="ui-confirm" disabled={busy} onClick={onCarryOn}>Carry on</Button></ButtonRow>
    </>
  )
}
