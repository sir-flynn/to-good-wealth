import { apart, bare } from '../../net/apart'
import type { CSSProperties, ReactNode } from 'react'
import { audio } from '../../audio'
import { Icon } from '../common/Icon'
import { plural } from '../logic/words'
import { money, shortMoney } from '../../net/money'
import type { SeatSlip } from '../logic/slips'
import { SEAT_HIGH } from './places'
import { type PublicPlayer, wayOf } from './public'
import styles from './Seat.module.css'
import { Slip } from './Slip'
import { usePlace, usePlaces } from './usePlaces'

interface SeatProps {
  player: PublicPlayer
  /** From 0, in the order that never changes. */
  seat: number
  /** Nothing before the first turn. */
  points?: number
  /** How many points it takes. Without it there is nothing to come towards, as while the points are counted. */
  flag?: number
  /** Where this player stands, "2nd" or "level 3rd". Only on their own card. */
  standing?: string
  playing: boolean
  me: boolean
  /** Why they are not here or have no turn, in a word or two: the third line of whoever plays, and for anybody else in place of less. */
  away?: string
  slip?: SeatSlip
}

const second = ({ ring }: PublicPlayer, points?: number) => (ring === 'inner' ? 'The Grind' : points === undefined ? 'The Good Life' : plural(points, 'point'))

/** How far somebody has come: out of The Grind, or to the flag. Nothing once there is nowhere to come to. */
interface Course {
  /** For the bar, 0 to 1. */
  part: number
  /** They may be further than they are seen to be. */
  more?: boolean
  /** All of it, for whoever does not see it. */
  said: string
}

function courseOf({ player, points, flag, me }: SeatProps): Course | null {
  if (player.ring === 'inner') {
    const { passive, expenses } = player.finances
    const { part, percent, more } = wayOf(player, me)
    return { part, more, said: `passive income ${money(passive)} of ${money(expenses)} expenses${more ? `, ${percent}% of the way or more` : ''}` }
  }
  if (points === undefined || !flag) return null
  return { part: Math.max(0, Math.min(1, Math.floor((points / flag) * 1000) / 1000)), said: `${plural(points, 'point')} of the ${flag} for the flag` }
}

/** Only to be seen, as the words beside it say the same. It moves when a figure does, and at no other time. */
const Bar = ({ course: { part, more } }: { course: Course }) => <span className={styles.bar} data-more={more || undefined} aria-hidden="true"><i style={{ transform: `scaleX(${part})` }} /></span>

/** About as wide as the letters of a sum are, in pixels at 14px. */
const wideOf = (words: string) => [...words].reduce((sum, letter) => sum + (/[.,]/.test(letter) ? 3.6 : /[ /-]/.test(letter) ? 4.6 : letter === 'm' ? 12 : 8.3), 0)
const shortest = new Intl.NumberFormat('en-GB', { notation: 'compact', maximumSignificantDigits: 2 })
/** '-£1.2m', where a card is at its narrowest. */
const leastMoney = (n: number) => `${n < 0 ? '-' : ''}£${shortest.format(Math.abs(n)).toLowerCase()}`
/** The two sums in as many of their digits as there is room for. */
function sumsIn({ passive, expenses }: PublicPlayer['finances'], room: number): string {
  const ways = [money, shortMoney].flatMap((of) => [' of ', ' / ', '/'].map((between) => `${of(passive)}${between}${of(expenses)}`))
  return ways.find((words) => wideOf(words) <= room) ?? `${leastMoney(passive)}/${leastMoney(expenses)}`
}
const STAMPS = 38 // with the gap before them

const LETTER = 8.5 // as wide as most are
/** A name too long for its card takes two lines, and never loses a letter. */
const isLong = (name: string, style: CSSProperties, edges: number) => name.length * LETTER > parseFloat(`${style.width}`) - edges
/** One that would take three breaks where the line ends, and its title says what the medal would. */
const isPacked = (name: string, style: CSSProperties) => name.length * LETTER > 1.5 * (parseFloat(`${style.width}`) - 18)

const nameOf = (seat: SeatProps) => {
  const { player, points, standing, playing, me, away } = seat
  const inside = player.ring === 'inner'
  return [apart(player.name), player.honour && 'on the honours list', inside && 'in The Grind', courseOf(seat)?.said ?? (!inside && second(player, points)), standing, player.stamps.length > 0 && plural(player.stamps.length, 'stamp'), playing && (me ? 'your turn' : 'playing now'), away?.toLowerCase()].filter(Boolean).join(', ')
}

/** Somebody's place card. A wide window has room for each to open by itself. */
export function Seat({ onOpen, ...seat }: SeatProps & { onOpen: () => void }) {
  const { player, points, flag, standing, playing, me, away, slip } = seat
  const style = usePlace(`seat ${seat.seat + 1}`)
  if (!style) return null
  const course = courseOf(seat)
  const third = playing || away
  const room = parseFloat(`${style.width}`) - (parseFloat(`${style.width}`) <= 130 ? 18 : 30) // without its edges, as Seat.module.css has them
  const marks = player.stamps.length > 0
  const sums = player.ring === 'inner' ? sumsIn(player.finances, room) : ''
  const fitting = !sums || wideOf(sums) + STAMPS <= room // the card that opens has the stamps too
  return (
    <li className={styles.place} style={third ? { ...style, height: `${SEAT_HIGH}px` } : style} aria-current={playing || undefined} data-seat={seat.seat + 1}>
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
          {sums ? <span data-sums>{sums}</span> : points === undefined ? second(player) : <span><b>{points}</b>{course ? ` of ${flag}` : <span className={styles.unit}> points</span>}</span>}
          {standing ? <span>{standing}</span> : marks && fitting && <span><StampMark /> {player.stamps.length}</span>}
        </span>
        {course && <Bar course={course} />}
        {third && <span className={`${styles.third} ${playing ? (me ? styles.yours : '') : styles.gone}`}>{away ?? (me ? 'Your turn' : 'Playing now')}</span>}
        {playing && <><i data-turn className={`${styles.line} ${me ? styles.yours : ''}`} /></>}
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

/** What there is room for beside the bar of somebody on a phone: the card that opens has the sums. */
function briefly({ player, points, flag, me }: SeatProps): string {
  if (player.ring === 'inner') { const { percent, more } = wayOf(player, me); return `${percent}%${more ? '+' : ''}` }
  return points === undefined ? '–' : flag ? `${points} of ${flag}` : plural(points, 'point')
}

function Small({ letters, ...seat }: SeatProps & { letters: boolean }) {
  const { player, points, standing, playing, me } = seat
  const style = usePlace(`seat ${seat.seat + 1}`)
  const short = letters && !me
  const course = courseOf(seat)
  const outside = player.ring === 'outer'
  return style && (
    <span className={`${styles.small} ${short ? styles.letters : ''}`} style={{ ...style, borderLeftColor: player.colour }} data-seat={seat.seat + 1}>
      <span className={styles.name}><bdi>{me ? 'You' : short ? bare(player.name).slice(0, 2) : player.name}</bdi></span>
      {course && <Bar course={course} />}
      <span>{!letters ? briefly(seat) : outside ? short ? points ?? '–' : <><b>{points ?? '–'}</b>{standing && `, ${standing.replace('level ', '')}`}</> : me && briefly(seat)}</span>
      {playing && <i data-turn className={`${styles.line} ${styles.yours}`} />}
    </span>
  )
}
