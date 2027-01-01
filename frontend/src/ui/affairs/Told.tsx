import { type ReactNode, useEffect, useRef } from 'react'
import type { Card, Player } from '../../net/protocol'
import { useMoreBelow } from '../common/useMoreBelow'
import { Swatch } from '../players/Swatch'
import { Answers } from '../table/Answers'
import { Emblem } from '../table/emblems/Emblem'
import { type EmblemName, emblemOf } from '../table/emblems/names'
import { PaperCard } from '../table/PaperCard'
import { usePlaces } from '../table/usePlaces'
import type { ActionSender } from '../turn/useAction'
import styles from './Told.module.css'
import { useBrief } from './useBrief'

/** Most hobbies are company, whatever else they are. */
const HOBBIES: Record<string, EmblemName> = { bees: 'bee', flying: 'plane' }
const pictureOf = (card: Card): EmblemName => (card.hobby ? HOBBIES[card.hobby.id] ?? 'cups' : emblemOf(card))

interface Props {
  /** An offer has figures and facts, a story has people in it, and a report says what came of either. */
  form: 'offer' | 'story' | 'report'
  card: Card
  /** Whose card it is, when it is somebody else's. They have hardly any room to read it in, so all of it is words. */
  theirs?: Player
  tale?: ReactNode
  figures?: ReactNode
  /** What goes with the figures, for as long as there is any room for it there. */
  facts?: ReactNode
  /** Under the figures or, where there is less room, at the end of the words, which is all that may have to be scrolled to. */
  rule?: ReactNode
  answers?: ReactNode
  /** Changes with whatever the card has to say, which is then read from its beginning. */
  news?: string
  /** The small print that goes with the words. */
  children?: ReactNode
}

/** A card about people: a paper with its emblem beside the title, for as long as there is room for one. */
export function Told({ form, card, theirs, tale, figures, facts, rule, answers, news = '', children }: Props) {
  const inside = useRef<HTMLDivElement>(null)
  const words = useRef({ get current() { return inside.current?.parentElement ?? null } }).current
  const told = `${card.id} ${news}`
  const brief = useBrief(inside, told)
  const { form: laid } = usePlaces().places
  const last = Boolean(theirs) || brief > 0 || laid === 'side'
  const less = Boolean(theirs) || brief === 2
  const more = useMoreBelow(words)
  useEffect(() => { words.current?.scrollTo(0, 0) }, [told, words])
  return (
    <PaperCard
      form={form}
      title={card.title}
      whose={theirs // whether there is room for the emblem is settled here, and not by the table, which only keeps some for that of a deal
        ? <p className={styles.whose}><Swatch colour={theirs.colour} edged /> {theirs.name}'s card</p>
        : !brief && <div className={styles.emblem}><Emblem name={pictureOf(card)} square /></div>}
      words={
        <div ref={inside} className={styles.told} data-told={form} data-brief={brief || undefined} data-theirs={theirs && true} data-split={(form === 'offer' && Boolean(figures)) || undefined} data-more={more || undefined}>
          {tale && <p className={styles.tale}>{tale}</p>}
          {children}
          {theirs && figures}
          {less && facts}
          {last && rule}
        </div>
      }
      figures={!theirs && (figures || (!less && facts) || (!last && rule)) && <div className={styles.figures}>{figures}{!less && facts}{!last && rule}</div>}
      answers={answers}
    />
  )
}

/** The one thing left to do with a card that has said all it had to say. */
export const Done = ({ label, act, busy }: ActionSender & { label: string }) => (
  <Answers only busy={busy} answers={[{ label, cue: 'ui-confirm', onPress: () => act({ type: 'done' }) }]} />
)
