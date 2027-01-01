import { type ReactNode, useEffect, useRef } from 'react'
import { HardshipNote } from '../card/HardshipNote'
import { Button } from '../common/Button'
import { useMoreBelow } from '../common/useMoreBelow'
import { cardMoves } from '../logic/cardMoves'
import type { FormProps } from '../table/forms'
import { PaperCard } from '../table/PaperCard'
import { Emblem } from '../table/emblems/Emblem'
import { emblemOf } from '../table/emblems/names'
import { usePlaces } from '../table/usePlaces'
import { Besides, isSunk } from './Besides'
import { Choices } from './Choice'
import styles from './Told.module.css'
import { useBrief } from './useBrief'

interface Props {
  /** An offer has figures and facts, a story has people in it, and a report says what came of either. */
  form: 'offer' | 'story' | 'report'
  from: FormProps
  /** Its words, where they still have to be told. */
  tale?: ReactNode
  figures?: ReactNode
  /** What goes with the figures, for as long as there is any room for it there. */
  facts?: ReactNode
  /** Under the figures or, where there is less room, at the end of the words, which is all that may have to be scrolled to. */
  rule?: ReactNode
  /** What may be answered. Once there is nothing to answer, there is one way on. */
  asks: ReactNode
  /** Changes with whatever the card has to say, which is then read from its beginning. */
  news?: string
  /** The small print that goes with the words. */
  children?: ReactNode
}

/** A card about people: a paper with its emblem beside the title, for as long as there is room for one. */
export function Told({ form, from: { card, state, me, act, busy }, tale, figures, facts, rule, asks, news = '', children }: Props) {
  const { accept, finish } = cardMoves(card, state, me)
  const inside = useRef<HTMLDivElement>(null)
  const words = useRef({ get current() { return inside.current?.parentElement ?? null } }).current
  const told = `${card.id} ${news}`
  const brief = useBrief(inside, told)
  const last = brief > 0 || usePlaces().places.form === 'side'
  const less = brief === 2
  const more = useMoreBelow(words)
  const stand = <>{figures}{!less && facts}{!last && rule}</>
  useEffect(() => { words.current?.scrollTo(0, 0) }, [told, words])
  return (
    <PaperCard
      form={form}
      title={card.title}
      whose={!brief && <div className={styles.emblem}><Emblem name={emblemOf(card)} square /></div>} // whether there is room for it is settled here, and not by the table, which only keeps some for that of a deal
      words={
        <div ref={inside} className={styles.told} data-told={form} data-brief={brief || undefined} data-split={(form === 'offer' && Boolean(figures) && !less) || undefined} data-more={more || undefined}>
          {isSunk(state) && <HardshipNote state={state} myId={me.id} />}
          {tale && <p className={styles.tale}>{tale}</p>}
          {children}
          <Besides card={card} state={state} me={me} />
          {less && facts}
          {last && rule}
        </div>
      }
      figures={(figures || (!less && facts) || (!last && rule)) && <div className={styles.figures}>{stand}</div>}
      answers={finish && (accept ? asks : <Choices stacked={false}><Button primary cue="ui-confirm" disabled={busy} onClick={() => act({ type: 'done' })}>{finish}</Button></Choices>)}
    />
  )
}
