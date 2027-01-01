import { useRef } from 'react'
import { audio } from '../audio'
import type { GameState, Player } from '../net/protocol'
import { useGame } from '../net/store'
import { Button } from '../ui/common/Button'
import styles from './PlayerList.module.css'
import { PlayerRow } from './PlayerRow'
import { MOST_PLAYERS, seatOf } from './starting'

interface Props { state: GameState; me: Player; hosting: boolean }

/** Who is at the table, on a phone, where a place card has no room to open. */
export function PlayerList({ state, me, hosting }: Props) {
  const send = useGame((game) => game.send)
  const title = useRef<HTMLHeadingElement>(null)
  const free = MOST_PLAYERS - state.players.length

  return (
    <section className={styles.players} aria-labelledby="players-title">
      <h2 ref={title} id="players-title" tabIndex={-1} className={styles.title}>Players</h2>
      <ul>
        {state.players.map((player) => (
          <PlayerRow
            key={player.id}
            player={player}
            dream={state.dreams.find((dream) => dream.id === player.dreamId)}
            isMe={player.id === me.id}
            seat={seatOf(player, state.hostId)}
            onRemove={hosting && player.id !== me.id ? () => {
              audio.play('ui-cancel')
              send({ type: 'removePlayer', playerId: player.id })
              title.current?.focus({ preventScroll: true }) // the button goes with them
            } : undefined}
          />
        ))}
      </ul>
      <div className={styles.more}>
        <p className={styles.room}>{free === 0 ? 'The table is full.' : `Room for ${free} more.`}</p>
        {hosting && free > 0 && <Button onClick={() => send({ type: 'addBot' })}>Add a bot</Button>}
      </div>
    </section>
  )
}
