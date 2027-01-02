import { apart } from '../../net/apart'
import type { CSSProperties } from 'react'
import { audio } from '../../audio'
import { plural } from '../logic/words'
import type { OpenPanel } from '../panels'
import { atSeat } from '../players/at'
import type { PublicPlayer } from '../table/public'
import { Crew, Seat } from '../table/Seat'
import look from '../table/Seat.module.css'
import { usePlace, usePlaces } from '../table/usePlaces'
import styles from './EndSeats.module.css'

/** Somebody at the table as it ends. */
export interface Seated {
  player: PublicPlayer
  me: boolean
  /** Nothing before the count has begun. */
  points?: number
  /** Their card stands on the podium, and only its outline is left here. */
  onSteps?: boolean
}

/** Everybody's place card, in the order of the seats. Points are all that counts now, also for whoever is still in The Grind. */
export function EndSeats({ seated, open }: { seated: Seated[]; open?: OpenPanel }) {
  const { form } = usePlaces().places
  // on a phone this player's own card is the wide one, which has the first place
  const inOrder = form === 'laptop' ? seated : [...seated].sort((a, b) => Number(b.me) - Number(a.me))
  const seats = inOrder.map(({ player, me, points, onSteps }, seat) => ({ player: { ...player, ring: 'outer' as const, stamps: [] }, seat, me, points, onSteps, playing: false }))
  if (!open) return <ul className={styles.list} aria-hidden="true">{seats.map((seat) => <Counted key={seat.player.id} {...seat} />)}</ul>
  const show = (id?: string) => {
    if (id) atSeat(id)
    open('table')
  }
  return (
    <ul className={styles.list} aria-label="Around the table">
      {form === 'laptop' ? seats.map(({ onSteps, ...seat }) => (onSteps ? <OnPodium key={seat.player.id} {...seat} onOpen={() => show(seat.player.id)} /> : <Seat key={seat.player.id} {...seat} onOpen={() => show(seat.player.id)} />)) : <Crew seats={seats} onOpen={() => show()} />}
    </ul>
  )
}

const LETTER = 8.5
/** As Seat has it, so that no name changes when the results come. */
const isLong = (name: string, { width }: CSSProperties, edges: number) => name.length * LETTER > parseFloat(`${width}`) - edges

/** Where somebody's card stood before it went up the steps, which still opens it, as nothing on the steps can be pressed. Their name stays, as what opens hangs from it. */
function OnPodium({ player: { name, colour }, seat, me, points = 0, onOpen }: { player: { name: string; colour: string }; seat: number; me: boolean; points?: number; onOpen: () => void }) {
  const style = usePlace(`seat ${seat + 1}`)
  return style && (
    <li className={look.place} style={style}>
      <button
        type="button"
        className={`${styles.outline} ${styles.opens}`}
        style={{ borderLeft: `8px solid ${colour}` }}
        aria-haspopup="dialog"
        aria-label={`${apart(name)}, ${plural(points, 'point')}, on the podium. Look at ${me ? 'your' : 'their'} dream and money`}
        onClick={() => {
          audio.play('ui-click')
          onOpen()
        }}
      >
        <span className={`${look.name} ${isLong(name, style, 24) ? look.long : ''}`}><bdi>{name}</bdi></span>
      </button>
    </li>
  )
}

/** The same card, only to be seen: while the points are still being added up, and as an outline. The paper says all of it. */
function Counted({ player: { name, colour }, seat, me, points, onSteps }: { player: { name: string; colour: string }; seat: number; me: boolean; points?: number; onSteps?: boolean }) {
  const { form } = usePlaces().places
  const style = usePlace(`seat ${seat + 1}`)
  if (!style) return null
  if (onSteps && form === 'laptop') return <li className={`${look.place} ${styles.outline}`} style={style} aria-hidden="true" />
  const upright = form === 'upright'
  const short = upright && !me
  const long = isLong(name, style, form === 'laptop' ? 24 : 14) ? look.long : ''
  return form === 'laptop' ? (
    <li className={look.place} style={style}>
      <span className={`${look.seat} ${styles.still}`} style={{ borderLeftColor: colour }}>
        <span className={`${look.name} ${long}`}><bdi>{name}</bdi></span>
        {points !== undefined && <span className={look.second}><span><b>{points}</b><span className={look.unit}> points</span></span></span>}
      </span>
    </li>
  ) : (
    <li className={`${look.small} ${short ? look.letters : ''}`} style={{ ...style, borderLeftColor: colour }}>
      <span className={`${look.name} ${me || short ? '' : long}`}>{me ? 'You' : short ? name.slice(0, 2) : name}</span>
      {points !== undefined && <span>{upright ? points : `${points} points`}</span>}
    </li>
  )
}
