import type { ReactNode } from 'react'
import { useTight } from '../card/useTight'
import text from '../common/text.module.css'
import type { Fact } from '../logic/dreamNews'
import { Answers } from '../table/Answers'
import { PaperCard } from '../table/PaperCard'
import paper from '../card/YesOrNo.module.css'
import styles from './TableNews.module.css'

interface Props {
  title: string
  /** Over the title, when it is about somebody. */
  whose?: ReactNode
  emblem: ReactNode
  /** The emblem is a picture that wants the whole width. */
  picture?: boolean
  subtitle?: ReactNode
  goal?: string
  /** What the news is about, where the title does not say. */
  about?: ReactNode
  facts: Fact[]
  busy?: boolean
  onCarryOn: () => void
}

/** Something that changes the game for everybody, which waits until this player has read it. */
export function TableNews({ title, whose, emblem, picture, subtitle, goal, about, facts, busy = false, onCarryOn }: Props) {
  const { beside, narrow } = useTight()
  const list = (
    <ul className={styles.facts}>
      {facts.map(({ figure, words }) => <li key={words}><span className={`${text.figure} ${styles.figure}`}>{figure}</span><span>{words}</span></li>)}
    </ul>
  )
  return (
    <PaperCard
      form={picture ? 'deal' : 'report'}
      title={title}
      whose={whose}
      emblem={!(narrow && !picture) && emblem}
      words={
        <div className={paper.told}>
          {subtitle && <p>{subtitle}</p>}
          {goal && <p className={styles.goal}>{goal}</p>}
          {about && <div className={styles.about}>{about}</div>}
          {!beside && list}
        </div>
      }
      figures={beside && list}
      answers={<Answers only busy={busy} answers={[{ label: 'Carry on', cue: 'ui-confirm', onPress: onCarryOn }]} />}
    />
  )
}
