import { type ReactNode, useMemo, useRef } from 'react'
import { MOVE_PANEL } from '../turn/movePanel'
import { type Moment, placesFor } from './places'
import styles from './Table.module.css'
import { fromFoot, fromTop, PlacesContext, useRoom } from './usePlaces'

interface Props {
  moment: Moment
  /** What lies under all the rest. */
  under?: ReactNode
  /** The card that is out or else the dice, and whether it is this player's move. Nothing on somebody else's turn without a card. */
  move?: ReactNode
  mine: boolean
  /** Somebody is moving, or there is a card to read, so the page had better not reload itself now. */
  going?: boolean
  /** A card, a question to everybody or a headline is out, which on a phone takes the room that a notice would have. */
  full?: boolean
  /** Each a `Thing`, from left to right. */
  things: ReactNode
  /** Each a `Seat`, by seat. */
  seats: ReactNode
  /** Flag, newspaper, envelope, help, sound and settings. */
  corner?: ReactNode
  /** What the board has beside it, such as the way to the whole bay. The board itself is behind the table, so a hand turns it wherever nothing lies. */
  board?: ReactNode
  /** The one line on the edge of the table. */
  strip?: ReactNode
  /** What lies open over it all. */
  opened?: ReactNode
}

/** The table, with its five places. Where each stands is said by `placesFor` alone. In the page, and so with Tab, the move comes first, then the things, the seats and the corner, and the board last. */
export function Table({ moment, under, move, mine, going, full, things, seats, corner, board, strip, opened }: Props) {
  const inner = useRef<HTMLDivElement>(null)
  const { width, height } = useRoom(inner)
  const { ring, seats: count, playing, dealt, touched, story, need, least, folded, strip: said } = moment
  const places = useMemo(() => placesFor(width, height, moment), [width, height, ring, count, playing, dealt, touched, story, need, least, folded, said]) // the same numbers, whoever wrote them down
  const at = places.at[dealt ? 'card' : 'dice']
  const laid = useMemo(() => ({ width, height, places }), [width, height, places])
  return (
    <PlacesContext value={laid}>
      <div className={styles.room} data-form={places.form} data-on="dusk" data-going={going || undefined} data-full={full || undefined}>
        <div className={styles.surface} style={{ top: `calc(${places.edge}px + var(--safe-top))` }} />
        <main ref={inner} className={styles.inner} aria-label="The table">
          {under}
          {move && at && (
            <section id={MOVE_PANEL} className={styles.move} style={dealt && places.form !== 'side' ? fromFoot(at, height) : fromTop(at)} tabIndex={-1} data-yours={mine || undefined} aria-label={mine ? 'Your move' : 'Current move'}>{move}</section>
          )}
          <ul className={styles.list} aria-label="Your things">{things}</ul>
          {strip}
          <ul className={styles.list} aria-label="Around the table">{seats}</ul>
          {corner}
          {board}
        </main>
        {opened}
      </div>
    </PlacesContext>
  )
}
