import { apart } from '../net/apart'
import { useSyncExternalStore } from 'react'
import { audio } from '../audio'
import type { GameState, Player } from '../net/protocol'
import styles from './Crew.module.css'
import { seatWord, seatWords } from './seatWords'
import { seatOf } from './starting'

const ROOMY = 3 // at the table, and even on a narrow phone a name has room for more than its first letters
const LETTERS = 3

const narrow = matchMedia('(max-width: 739px)')
const onChange = (change: () => void) => {
  narrow.addEventListener('change', change)
  return () => narrow.removeEventListener('change', change)
}
const isNarrow = () => narrow.matches

interface Props { state: GameState; me: Player; onOpen: () => void }

/** Everybody in one row on a phone, and one button for all of it, as no card of them is wide enough for a thumb. */
export function Crew({ state: { players, hostId }, me, onOpen }: Props) {
  const short = useSyncExternalStore(onChange, isNarrow, isNarrow) && players.length > ROOMY
  return (
    <button
      type="button"
      className={styles.crew}
      aria-label={`${players.map((player) => `${apart(player.name)}, ${seatWords(player, seatOf(player, hostId), player.id === me.id)}`).join('. ')}. Look at everybody`}
      onClick={() => {
        audio.play('ui-click')
        onOpen()
      }}
    >
      {players.map((player) => {
        const isMe = player.id === me.id
        return (
          <span key={player.id} className={`${styles.card} ${isMe ? styles.me : ''}`} style={{ borderLeftColor: player.colour }}>
            <span className={styles.name}>{isMe ? 'You' : short ? player.name.slice(0, LETTERS) : player.name}</span>
            <span className={styles.word}>{seatWord(player, seatOf(player, hostId), isMe)}</span>
          </span>
        )
      })}
    </button>
  )
}
