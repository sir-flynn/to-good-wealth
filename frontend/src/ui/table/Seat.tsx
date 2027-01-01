import { apart, bare } from '../../net/apart'
import type { CSSProperties, ReactNode } from 'react'
import { audio } from '../../audio'
import { Icon } from '../common/Icon'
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
  /** Why they are not here or have no turn, in a word or two: the third line of whoever plays, and for anybody else in place of less. */
  away?: string
  slip?: SeatSlip
}

const second = ({ ring }: PublicPlayer, points?: number) => (ring === 'inner' ? 'The Grind' : points === undefined ? 'The Good Life' : plural(points, 'point'))

const LETTER = 8.5 // as wide as most are
/** A name too long for its card takes two lines, and never loses a letter. */
const isLong = (name: string, style: CSSProperties, edges: number) => name.length * LETTER > parseFloat(`${style.width}`) - edges
/** One that would take three breaks where the line ends, and its title says what the medal would. */
const isPacked = (name: string, style: CSSProperties) => name.length * LETTER > 1.5 * (parseFloat(`${style.width}`) - 18)

const nameOf = ({ player, points, standing, playing, me, away }: SeatProps) =>
  [apart(player.name), player.honour && 'on the honours list', player.ring === 'inner' ? 'in The Grind' : second(player, points), standing, player.stamps.length > 0 && plural(player.stamps.length, 'stamp'), playing && (me ? 'your turn' : 'playing now'), away?.toLowerCase()].filter(Boolean).join(', ')

/** Somebody's place card. A wide window has room for each to open by itself. */
export function Seat({ onOpen, ...seat }: SeatProps & { onOpen: () => void }) {
  const { player, points, standing, playing, me, away, slip } = seat
  const style = usePlace(`seat ${seat.seat + 1}`)
  if (!style) return null
  const outside = player.ring === 'outer' && points !== undefined
  const gone = !playing && away
  return (
    <li className={styles.place} style={style} aria-current={playing || undefined} data-seat={seat.seat + 1}>
      <button
        type="button"
        className={styles.seat}
        style={{ borderLeftColor: player.colour }}
        aria-haspopup="dialog"
        aria-label={`${nameOf(seat)}.${slip ? ` ${slip.words}.` : ''} Look at ${me ? 'your' : 'their'} dream and money`}
        onClick={() => {
          audio.play('ui-click')
          onOpen()
        }}
      >
        <span className={`${styles.name} ${isLong(player.name, style, player.honour ? 42 : 24) ? styles.long : ''} ${isPacked(player.name, style) ? styles.packed : ''}`}>{player.honour && !isPacked(player.name, style) && <span className={styles.medal}><Icon name="honour" size={15} weight={9} /></span>}<bdi>{player.name}</bdi></span>
        <span className={styles.second}>
          {outside ? <span><b>{points}</b><span className={styles.unit}> points</span></span> : !gone && second(player)}
          {gone ? <span>{gone}</span> : standing ? <span>{standing}</span> : player.stamps.length > 0 && <span><StampMark /> {player.stamps.length}</span>}
        </span>
        {playing && <><span className={`${styles.third} ${me ? styles.yours : ''}`}>{away ?? (me ? 'Your turn' : 'Playing now')}</span><i data-turn className={`${styles.line} ${me ? styles.yours : ''}`} /></>}
      </button>
      {slip && <span className={styles.below}><Slip slip={slip} /></span>}
    </li>
  )
}

const StampMark = () => (
  <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M5 3h14v18H5z" /><circle cx="12" cy="10" r="3.2" /><path d="M9 17h6" /></svg>
)

/** Everybody in one row, and one button for all of it, as no card of them is wide enough for a thumb. */
export function Crew({ seats, onOpen, flag }: { seats: SeatProps[]; onOpen: () => void; /** What stands at its end without being a button. */ flag?: ReactNode }) {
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
    <span className={`${styles.small} ${short ? styles.letters : ''}`} style={{ ...style, borderLeftColor: player.colour }} data-seat={seat + 1}>
      <span className={`${styles.name} ${!me && !short && isLong(player.name, style, 14) ? styles.long : ''}`}><bdi>{me ? 'You' : short ? bare(player.name).slice(0, 2) : player.name}</bdi></span>
      <span>{short ? points ?? '–' : letters && player.ring === 'outer' ? <><b>{points ?? '–'}</b>{standing && `, ${standing.replace('level ', '')}`}</> : second(player, points)}</span>
      {playing && <i data-turn className={`${styles.line} ${styles.yours}`} />}
    </span>
  )
}
