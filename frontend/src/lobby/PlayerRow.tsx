import type { Dream, Player } from '../net/protocol'
import { IconButton } from '../ui/common/IconButton'
import styles from './PlayerList.module.css'

interface Props {
  player: Player
  dream: Dream | undefined
  isMe: boolean
  isHost: boolean
  /** Takes you to your own choices. */
  onChange: (() => void) | undefined
  onRemove: (() => void) | undefined
}

function role({ bot }: Player, isMe: boolean, isHost: boolean) {
  if (isMe) return isHost ? 'You, host' : 'You'
  if (isHost) return 'Host'
  return bot ? 'Bot' : null
}

export function PlayerRow({ player, dream, isMe, isHost, onChange, onRemove }: Props) {
  const tag = role(player, isMe, isHost)
  const plans = player.connected || player.bot ? `Bound for ${dream?.name ?? 'a dream'}` : 'Reconnecting…'
  return (
    <li className={styles.row}>
      <span className={styles.colour} style={{ background: player.colour }} />
      <div className={styles.who}>
        <p className={styles.line}>
          <span className={styles.name}>{player.name}</span>
          {tag && <span className={styles.tag}>{tag}</span>}
        </p>
        <p className={styles.detail} title={plans}>{plans}</p>
      </div>
      {onChange && <button type="button" className={`button ${styles.change}`} aria-label="Change your piece or dream" onClick={onChange}>Change</button>}
      {onRemove && <IconButton icon="close" label={`Remove ${player.name}`} onClick={onRemove} />}
    </li>
  )
}
