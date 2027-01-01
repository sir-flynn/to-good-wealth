import { createContext, type ReactNode, useContext, useId, useLayoutEffect, useRef } from 'react'
import { useMoreBelow } from '../common/useMoreBelow'
import { type Brief, useBrief, useEmblem } from './giveWay'
import './film.css'
import './room.css'
import styles from './PaperCard.module.css'
import { usePlaces } from './usePlaces'

/** What the move has told so far. When that changes, a paper is read from its beginning again. */
export const ToldContext = createContext('')

/** How a card is laid out. What it is about has a form of its own in ui/table/forms, which fills one of these. */
export type PaperForm = 'deal' | 'offer' | 'story' | 'letter' | 'bill' | 'report'

/** What may be told in less room, for the card to say how much it has. */
type Part = ReactNode | ((brief: Brief) => ReactNode)

const inFull = (part: Part, brief: Brief) => (typeof part === 'function' ? part(brief) : part)

interface Props {
  form: PaperForm
  title: string
  /** For a sheet that is named by it. */
  titleId?: string
  /** Whose card it is, when it is somebody else's. */
  whose?: ReactNode
  /** An `Emblem`, where there is room for it: across the top of a deal, and otherwise a square beside the title. */
  emblem?: ReactNode
  /** The only part that scrolls. */
  words?: Part
  figures?: Part
  /** Always in view, last. A letter's stand below the sheet, on the table. */
  answers?: ReactNode
}

/** A card or a paper on the table, always in this order: emblem, title, words, figures, answers. A form or a stage that gives one back by itself lies on the table without dusk round it: `MoveCard` sees to that. */
export function PaperCard({ form, title, titleId, whose, emblem, words, figures, answers }: Props) {
  const made = useId()
  const id = titleId ?? made
  const { places } = usePlaces()
  const card = useRef<HTMLElement>(null)
  const read = useRef<HTMLDivElement>(null)
  const more = useMoreBelow(read)
  const told = useContext(ToldContext)
  useLayoutEffect(() => { read.current?.scrollTo(0, 0) }, [told])
  const large = form === 'deal'
  const high = useEmblem(card, large && Boolean(emblem))
  const brief = useBrief(card, `${title} ${told}`, !large && form !== 'letter')
  const shows = emblem && form !== 'letter' && (large ? high > 0 : brief === 0)
  const sums = inFull(figures, brief)
  const place = places.at.card
  const last = answers && <div className={styles.answers} data-part data-on={form === 'letter' ? 'dusk' : undefined}>{answers}</div>
  return (
    <>
      <article ref={card} className={`${styles.card} ${styles[form]}`} data-on="paper" data-paper={large && emblem ? 'deal' : ''} data-brief={brief || undefined} style={large && place ? { height: place[3] - place[1] } : undefined} aria-labelledby={id}>
        <div className={styles.told}>
          {shows && <div className={styles.emblem} style={{ height: large ? high : undefined }} aria-hidden="true">{emblem}</div>}
          <header className={styles.header} data-part>
            {whose}
            <h1 id={id} tabIndex={-1} className={styles.title}>{title}</h1>
          </header>
          {words && <div ref={read} className={styles.words} data-part data-words="" data-more={more || undefined}>{inFull(words, brief)}</div>}
        </div>
        {(sums || (last && form !== 'letter')) && (
          <div className={styles.asked}>
            {sums && <div className={styles.figures} data-part>{sums}</div>}
            {form !== 'letter' && last}
          </div>
        )}
      </article>
      {form === 'letter' && last}
    </>
  )
}
