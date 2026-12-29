import { useState } from 'react'
import { audio } from '../audio'
import type { Dream, Player } from '../net/protocol'
import styles from './PlayerList.module.css'
import type { Seat } from './starting'

interface Props {
  player: Player
  dream: Dream | undefined
  isMe: boolean
  isHost: boolean
  seat: Seat
  /** Takes you to your own choices. */
  onChange: (() => void) | undefined
  onRemove: (() => void) | undefined
}

function role({ bot }: Player, isMe: boolean, isHost: boolean) {
  if (isMe) return isHost ? 'You, host' : 'You'
  if (isHost) return 'Host'
  return bot ? 'Bot' : null
}

function detail(seat: Seat, isMe: boolean, dream = 'a dream') {
  if (seat === 'away') return 'Reconnecting…'
  if (seat === 'ready') return `Ready for ${dream}`
  return seat === 'host' || isMe ? `Bound for ${dream}` : 'Still choosing'
}

export function PlayerRow({ player, dream, isMe, isHost, seat, onChange, onRemove }: Props) {
  const [asking, setAsking] = useState<boolean>() // false once they have thought better of it
  const tag = role(player, isMe, isHost)
  const plans = detail(seat, isMe, dream?.name)
  return (
    <li className={styles.row}>
      <span className={styles.colour} style={{ background: player.colour }} />
      <div className={styles.who}>
        <p className={styles.line}>
          <span className={styles.name}>{player.name}</span>
          {tag && <span className={styles.tag}>{tag}</span>}
        </p>
        <p className={`${styles.detail} ${seat === 'ready' ? styles.ready : ''}`} title={plans}>{plans}</p>
      </div>
      {onChange && <button type="button" className={`button ${styles.change}`} aria-label="Change your piece or dream" onClick={onChange}>Change</button>}
      {onRemove && !asking && (
        <button
          type="button"
          className={`button ${styles.remove}`}
          aria-label={`Remove ${player.name}`}
          autoFocus={asking === false}
          onClick={() => {
            if (player.bot) return onRemove()
            audio.play('ui-click')
            setAsking(true)
          }}
        >
          Remove
        </button>
      )}
      {onRemove && asking && (
        <div className={styles.question} role="group" aria-label={`Remove ${player.name}?`}>
          <p>Remove {player.name} from this game?</p>
          <button type="button" className={`button ${styles.remove}`} autoFocus onClick={() => setAsking(false)}>Keep them</button>
          <button type="button" className={`button ${styles.remove}`} onClick={onRemove}>Remove</button>
        </div>
      )}
    </li>
  )
}
