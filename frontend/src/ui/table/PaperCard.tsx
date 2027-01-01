import { createContext, type ReactNode, useContext, useId, useLayoutEffect, useRef } from 'react'
import { useMoreBelow } from '../common/useMoreBelow'
import './room.css'
import styles from './PaperCard.module.css'
import { usePlaces } from './usePlaces'

/** What the move has told so far. When that changes, a paper is read from its beginning again. */
export const ToldContext = createContext('')

/** How a card is laid out. What it is about has a form of its own in ui/table/forms, which fills one of these. */
export type PaperForm = 'deal' | 'offer' | 'story' | 'letter' | 'bill' | 'report'

interface Props {
  form: PaperForm
  title: string
  /** Whose card it is, when it is somebody else's. */
  whose?: ReactNode
  /** An `Emblem`, where there is room for it. */
  emblem?: ReactNode
  /** The only part that scrolls. */
  words?: ReactNode
  figures?: ReactNode
  /** Always in view, last. A letter's stand below the sheet, on the table. */
  answers?: ReactNode
}

/** A card or a paper on the table, always in this order: emblem, title, words, figures, answers. A form or a stage that gives one back by itself lies on the table without dusk round it: `MoveCard` sees to that. */
export function PaperCard({ form, title, whose, emblem, words, figures, answers }: Props) {
  const id = useId()
  const { places } = usePlaces()
  const read = useRef<HTMLDivElement>(null)
  const more = useMoreBelow(read)
  const told = useContext(ToldContext)
  useLayoutEffect(() => { read.current?.scrollTo(0, 0) }, [told])
  const tall = form === 'deal' ? places.emblem : 96
  const shows = emblem && form !== 'letter' && places.emblem > 0
  const place = places.at.card
  const last = answers && <div className={styles.answers} data-part data-on={form === 'letter' ? 'dusk' : undefined}>{answers}</div>
  return (
    <>
      <article className={`${styles.card} ${styles[form]}`} data-on="paper" data-paper={form === 'deal' && emblem ? 'deal' : ''} style={form === 'deal' && place ? { height: place[3] - place[1] } : undefined} aria-labelledby={id}>
        <div className={styles.told}>
          {shows && <div className={styles.emblem} style={{ height: tall }} aria-hidden="true">{emblem}</div>}
          <header className={styles.header} data-part>
            {whose}
            <h1 id={id} tabIndex={-1} className={styles.title}>{title}</h1>
          </header>
          {words && <div ref={read} className={styles.words} data-part data-more={more || undefined}>{words}</div>}
        </div>
        {(figures || (last && form !== 'letter')) && (
          <div className={styles.asked}>
            {figures && <div className={styles.figures} data-part>{figures}</div>}
            {form !== 'letter' && last}
          </div>
        )}
      </article>
      {form === 'letter' && last}
    </>
  )
}
