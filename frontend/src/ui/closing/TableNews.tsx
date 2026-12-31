import { Button } from '../common/Button'
import { ButtonRow } from '../common/ButtonRow'
import { Icon } from '../common/Icon'
import type { IconName } from '../common/icons'
import text from '../common/text.module.css'
import type { Fact } from '../logic/dreamNews'
import styles from './TableNews.module.css'

interface Props { /** Big news, with an icon that moves. */ grand?: boolean; title: string; subtitle?: string; icon: IconName; goal?: string; /** What the news is about, where the title does not say. */ about?: string; facts: Fact[]; busy?: boolean; onCarryOn: () => void }

/** Something that changes the game for everybody, which waits until this player has read it. */
export function TableNews({ grand, title, subtitle, icon, goal, about, facts, busy, onCarryOn }: Props) {
  return (
    <>
      <header className={`${styles.won} ${grand ? styles.grand : ''}`}>
        <div>
          <h2 className={text.title}>{title}</h2>
          <p>{subtitle}</p>
        </div>
        <span className={styles.icon}><Icon name={icon} size={36} /></span>
      </header>
      {goal && <p className={styles.goal}>{goal}</p>}
      {about && <p className={`${text.body} ${styles.about}`}>{about}</p>}
      <ul className={styles.facts}>
        {facts.map(({ figure, words }) => (
          <li key={words}><span className={`${text.figure} ${styles.figure}`}>{figure}</span><span>{words}</span></li>
        ))}
      </ul>
      <ButtonRow><Button primary cue="ui-confirm" disabled={busy} onClick={onCarryOn}>Carry on</Button></ButtonRow>
    </>
  )
}
