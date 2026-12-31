import type { GameState, Player } from '../../net/protocol'
import { shortMoney } from '../../net/money'
import { useSettings } from '../../settings/store'
import { Icon } from '../common/Icon'
import { HonourMark } from '../honours/HonourMark'
import text from '../common/text.module.css'
import { stampCount, stampWords } from '../logic/dreamRoute'
import { scoreOf } from '../logic/standings'
import { playerStatus } from '../logic/status'
import { CourseBar } from '../race/CourseBar'
import styles from './PlayerChip.module.css'
import { Swatch } from './Swatch'

interface Props { player: Player; state: GameState; myId: string }

function Tag({ player, myId }: Omit<Props, 'state'>) {
  const tag = player.id === myId ? 'you' : player.bot ? 'bot' : null
  return tag && <span className={text.hidden}> ({tag})</span>
}

const FITS_ON_A_LINE = 12 // letters, beside the money
const LONGEST_WORD = 17 // that fits on a line of its own in small type
const NARROWEST_LINE = 16 // letters in small type, with six at the table

/** A name that a title has made long. It goes over two small lines, and its chip is wider, so that all of it can be read. */
export const isTitledLong = ({ name, honour }: Player) => Boolean(honour) && name.length > FITS_ON_A_LINE

/** In letters of a usual width. */
const widthOf = (words: string[]) => { const line = words.join(' '); return line.length + (line.match(/[mw]/gi)?.length ?? 0) / 2 }

/** Whether a name fits on two lines of the narrowest chip without breaking a word. */
function fitsWordByWord(name: string) {
  const words = name.split(' ')
  return words.some((_, i) => widthOf(words.slice(0, i + 1)) <= NARROWEST_LINE && widthOf(words.slice(i + 1)) <= NARROWEST_LINE)
}

function nameLook(player: Player) {
  if (!isTitledLong(player)) return styles.name
  const broken = player.name.split(' ').some((word) => word.length > LONGEST_WORD) ? styles.unbroken : fitsWordByWord(player.name) ? '' : styles.packed
  return `${styles.name} ${styles.titled} ${broken}`
}

export function PlayerChip({ player, state, myId }: Props) {
  const active = player.id === state.turnId
  const still = useSettings((s) => s.reducedMotion)
  const look = [styles.chip, isTitledLong(player) && styles.wide, active && styles.active, active && player.id === myId && styles.mine, active && !still && styles.passing]
  const score = scoreOf(state, player.id) // there is none once the table plays on after the end
  return (
    <li className={look.filter(Boolean).join(' ')} aria-current={active || undefined}>
      <span className={styles.line}>
        <Swatch colour={player.colour} edged={active} />
        <span className={nameLook(player)}>{player.name}<Tag player={player} myId={myId} /></span>
        <span className={styles.cash}>{shortMoney(player.cash)}</span>
      </span>
      <span className={styles.line}>
        {active && <Icon name="play" size={13} weight={14} />}
        <span className={styles.status}>{playerStatus(player, state, myId)}</span>
        <span className={styles.stamps} title={`${stampWords(state, player)} in the passport`}>
          <span aria-hidden="true">{stampCount(state, player)}</span>
          <Icon name="passport" size={16} weight={8} />
          <span className={text.hidden}>{stampWords(state, player)}</span>
        </span>
      </span>
      {(score || player.honour) && (
        <span className={styles.race} title={score && state.race && `${score.total} points. The flag is at ${state.race.flag}`}>
          <HonourMark player={player} size={15} />
          {score && <CourseBar state={state} player={player} />}
          {score && <span className={styles.points}>{score.total}<span className={text.hidden}> points</span></span>}
        </span>
      )}
    </li>
  )
}
