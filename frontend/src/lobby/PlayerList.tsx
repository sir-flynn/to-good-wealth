import { audio } from '../audio'
import type { GameState, Player } from '../net/protocol'
import { useGame } from '../net/store'
import styles from './PlayerList.module.css'
import { PlayerRow } from './PlayerRow'
import { MOST_PLAYERS, seatOf } from './starting'

interface Props { state: GameState; me: Player; hosting: boolean; onChange: () => void }

export function PlayerList({ state, me, hosting, onChange }: Props) {
  const send = useGame((game) => game.send)
  const meFirst = [me, ...state.players.filter((player) => player.id !== me.id)]
  const free = MOST_PLAYERS - state.players.length

  return (
    <section className={styles.players} aria-labelledby="players-title">
      <h2 id="players-title" className={styles.title}>Players</h2>
      <ul>
        {meFirst.map((player) => (
          <PlayerRow
            key={player.id}
            player={player}
            dream={state.dreams.find((dream) => dream.id === player.dreamId)}
            isMe={player.id === me.id}
            isHost={player.id === state.hostId}
            seat={seatOf(player, state.hostId)}
            onChange={player.id === me.id ? onChange : undefined}
            onRemove={hosting && player.id !== me.id ? () => {
              audio.play('ui-cancel')
              send({ type: 'removePlayer', playerId: player.id })
            } : undefined}
          />
        ))}
      </ul>
      <p className={styles.room}>{free === 0 ? 'The table is full.' : `Room for ${free} more.`}</p>
    </section>
  )
}
