import type { ReactNode } from 'react'
import { HardshipNote } from '../card/HardshipNote'
import { Button } from '../common/Button'
import { cardMoves } from '../logic/cardMoves'
import type { FormProps } from '../table/forms'
import type { Brief } from '../table/giveWay'
import { PaperCard } from '../table/PaperCard'
import { Emblem } from '../table/emblems/Emblem'
import { emblemOf } from '../table/emblems/names'
import { usePlaces } from '../table/usePlaces'
import { Besides, isSunk } from './Besides'
import { Choices } from './Choices'
import styles from './Told.module.css'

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
  /** The small print that goes with the words. */
  children?: ReactNode
}

/** A card about people: a paper with its emblem beside the title, for as long as there is room for one. */
export function Told({ form, from: { card, state, me, act, busy }, tale, figures, facts, rule, asks, children }: Props) {
  const { accept, finish } = cardMoves(card, state, me)
  const side = usePlaces().places.form === 'side'
  const less = (brief: Brief) => brief === 2
  const last = (brief: Brief) => brief > 0 || side
  return (
    <PaperCard
      form={form}
      title={card.title}
      emblem={<Emblem name={emblemOf(card)} square />}
      words={(brief) => (
        <div className={styles.told} data-told={form} data-split={(form === 'offer' && Boolean(figures) && !less(brief)) || undefined}>
          {isSunk(state) && <HardshipNote state={state} myId={me.id} />}
          {tale && <p className={styles.tale}>{tale}</p>}
          {children}
          <Besides card={card} state={state} me={me} />
          {less(brief) && facts}
          {last(brief) && rule}
        </div>
      )}
      figures={(brief) => (figures || (!less(brief) && facts) || (!last(brief) && rule)) && <div className={styles.figures}>{figures}{!less(brief) && facts}{!last(brief) && rule}</div>}
      answers={finish && (accept ? asks : <Choices stacked={false}><Button primary cue="ui-confirm" disabled={busy} onClick={() => act({ type: 'done' })}>{finish}</Button></Choices>)}
    />
  )
}
