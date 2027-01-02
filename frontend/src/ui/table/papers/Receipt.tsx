import { type ReactNode, useId } from 'react'
import { Emblem } from '../emblems/Emblem'
import type { EmblemName } from '../emblems/names'
import { usePlaces } from '../usePlaces'
import { Laid } from './Laid'
import styles from './Receipt.module.css'

interface Props { title: string; emblem: EmblemName; /** As wide as a card, with its picture beside the title. */ wide?: boolean; /** Without its picture, where there is much to say. */ plain?: boolean; /** Under the title, where its picture leaves room. */ lead?: string; /** The part that gives way. */ words?: ReactNode; /** Always in view, above the torn edge. */ figures?: ReactNode; answers?: ReactNode }

/** A bill or a pay slip, torn off at the foot, with its one button on the table under it. */
export function Receipt({ title, emblem, wide, plain, lead, words, figures, answers }: Props) {
  const id = useId()
  const { places } = usePlaces()
  const shows = !plain && places.emblem > 0 && places.form !== 'side'
  const beside = wide || places.form !== 'laptop'
  return (
    <Laid narrow={!wide} answers={answers}>
      <article className={`${styles.receipt} ${beside ? styles.beside : ''}`} data-on="paper" aria-labelledby={id}>
        {shows && <div className={styles.emblem} aria-hidden="true"><Emblem name={emblem} square={beside} /></div>}
        <header className={styles.header} data-part><h1 id={id} tabIndex={-1} className={styles.title}>{title}</h1>{lead && <p className={styles.lead}>{lead}</p>}</header>
        {words && <div className={styles.words} data-part>{words}</div>}
        {figures && <div className={styles.figures} data-part>{figures}</div>}
        <div className={styles.torn} data-part />
      </article>
    </Laid>
  )
}
