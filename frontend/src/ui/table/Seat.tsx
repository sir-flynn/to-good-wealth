import type { CSSProperties, ReactNode } from 'react'
import { audio } from '../../audio'
import { plural } from '../logic/words'
import type { SeatSlip } from '../logic/slips'
import type { PublicPlayer } from './public'
import styles from './Seat.module.css'
import { Slip } from './Slip'
import { usePlace, usePlaces } from './usePlaces'

interface SeatProps {
  player: PublicPlayer
  /** From 0, in the order that never changes. */
  seat: number
  /** Nothing before the first turn. */
  points?: number
  /** Where this player stands, "2nd" or "level 3rd". Only on their own card. */
  standing?: string
  playing: boolean
  me: boolean
  /** The third line: whose turn it is, or why everybody waits. */
  line?: string
  slip?: SeatSlip
}

const second = ({ ring }: PublicPlayer, points = 0) => (ring === 'inner' ? 'The Grind' : plural(points, 'point'))

const LETTER = 8.5 // as wide as most are
/** A name too long for its card takes two lines, and never loses a letter. */
const isLong = (name: string, style: CSSProperties, edges: number) => name.length * LETTER > parseFloat(`${style.width}`) - edges

const nameOf = ({ player, points, standing, line }: SeatProps) =>
  [player.name, player.ring === 'inner' ? 'in The Grind' : plural(points ?? 0, 'point'), standing, player.stamps.length > 0 && plural(player.stamps.length, 'stamp'), line].filter(Boolean).join(', ')

/** Somebody's place card. A wide window has room for each to open by itself. */
export function Seat({ onOpen, ...seat }: SeatProps & { onOpen: () => void }) {
  const { player, points, standing, playing, me, line, slip } = seat
  const style = usePlace(`seat ${seat.seat + 1}`)
  if (!style) return null
  return (
    <li className={styles.place} style={style} aria-current={playing || undefined} data-seat={seat.seat + 1}>
      <button
        type="button"
        className={styles.seat}
        style={{ borderLeftColor: player.colour }}
        aria-haspopup="dialog"
        aria-label={`${nameOf(seat)}.${slip ? ` ${slip.words}.` : ''} Look at their dream and money`}
        onClick={() => {
          audio.play('ui-click')
          onOpen()
        }}
      >
        <span className={`${styles.name} ${isLong(player.name, style, 24) ? styles.long : ''}`}>{player.name}</span>
        <span className={styles.second}>
          {player.ring === 'inner' ? 'The Grind' : <span><b>{points ?? 0}</b><span className={styles.unit}> points</span></span>}
          {standing ? <span>{standing}</span> : player.stamps.length > 0 && <span><StampMark /> {player.stamps.length}</span>}
        </span>
        {playing && <span className={`${styles.third} ${me ? styles.yours : ''}`}>{line ?? (me ? 'Your turn' : 'Playing now')}</span>}
      </button>
      {slip && <span className={styles.below}><Slip slip={slip} /></span>}
    </li>
  )
}

const StampMark = () => (
  <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M5 3h14v18H5z" /><circle cx="12" cy="10" r="3.2" /><path d="M9 17h6" /></svg>
)

/** Everybody in one row, and one button for all of it, as no card of them is wide enough for a thumb. The flag stands at its end. */
export function Crew({ seats, onOpen, flag }: { seats: SeatProps[]; onOpen: () => void; flag?: ReactNode }) {
  const style = usePlace('crew')
  const { form } = usePlaces().places
  if (!style) return null
  return (
    <li className={styles.place} style={style}>
      <button
        type="button"
        className={styles.crew}
        aria-haspopup="dialog"
        aria-label={`${seats.map(nameOf).join('. ')}. Look at everybody`}
        onClick={() => {
          audio.play('ui-click')
          onOpen()
        }}
      >
        {seats.map((seat) => <Small key={seat.player.id} {...seat} letters={form === 'upright'} />)}
        {flag}
      </button>
    </li>
  )
}

function Small({ player, seat, points, standing, playing, me, letters }: SeatProps & { letters: boolean }) {
  const style = usePlace(`seat ${seat + 1}`)
  const short = letters && !me
  return style && (
    <span className={`${styles.small} ${short ? styles.letters : ''} ${playing ? styles.playing : ''}`} style={{ ...style, borderLeftColor: player.colour }} data-seat={seat + 1}>
      <span className={`${styles.name} ${!me && !short && isLong(player.name, style, 14) ? styles.long : ''}`}>{me ? 'You' : short ? player.name.slice(0, 2) : player.name}</span>
      <span>{short ? points ?? 0 : letters && player.ring === 'outer' ? <><b>{points ?? 0}</b>{standing && `, ${standing}`}</> : second(player, points)}</span>
    </span>
  )
}
