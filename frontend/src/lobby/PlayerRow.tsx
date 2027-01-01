import { apart } from '../net/apart'
import { useState } from 'react'
import type { Dream, Player } from '../net/protocol'
import { Button } from '../ui/common/Button'
import styles from './PlayerList.module.css'
import { RemoveQuestion } from './RemoveQuestion'
import { seatWords } from './seatWords'
import type { Seat } from './starting'

interface Props {
  player: Player
  dream: Dream | undefined
  isMe: boolean
  seat: Seat
  onRemove: (() => void) | undefined
}

export function PlayerRow({ player, dream, isMe, seat, onRemove }: Props) {
  const [asking, setAsking] = useState<boolean>() // false once they have thought better of it
  const words = seatWords(player, seat, isMe)
  return (
    <li className={styles.row} style={{ borderLeftColor: player.colour }}>
      <div className={styles.who}>
        <p className={styles.name}><bdi>{player.name}</bdi></p>
        <p className={styles.detail}>{words}{dream && seat !== 'choosing' && seat !== 'away' ? `. ${dream.name}` : ''}</p>
      </div>
      {onRemove && !asking && (
        <Button className={styles.remove} aria-label={`Remove ${apart(player.name)}`} autoFocus={asking === false} onClick={() => (player.bot ? onRemove() : setAsking(true))}>Remove</Button>
      )}
      {onRemove && asking && <RemoveQuestion name={player.name} onKeep={() => setAsking(false)} onRemove={onRemove} />}
    </li>
  )
}
