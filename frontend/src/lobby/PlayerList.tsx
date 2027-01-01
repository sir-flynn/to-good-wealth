import { useRef } from 'react'
import { audio } from '../audio'
import type { GameState, Player } from '../net/protocol'
import { useGame } from '../net/store'
import styles from './PlayerList.module.css'
import { PlayerRow } from './PlayerRow'
import { Plus } from './Plus'
import { FEWEST_PLAYERS, MOST_PLAYERS, seatOf } from './starting'
import { useAddBot } from './useAddBot'

interface Props { state: GameState; me: Player; hosting: boolean }

/** Who is at the table, on a phone, where a place card has no room to open. */
export function PlayerList({ state, me, hosting }: Props) {
  const send = useGame((game) => game.send)
  const addBot = useAddBot(state.players.length)
  const title = useRef<HTMLHeadingElement>(null)
  const free = MOST_PLAYERS - state.players.length
  const room = free === 0 ? 'The table is full.' : `Room for ${free} more.`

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
      {hosting && free > 0 ? (
        <button
          type="button"
          className={styles.add}
          data-next={state.players.length < FEWEST_PLAYERS || undefined}
          aria-label={`Add a bot in a free seat. ${room}`}
          onClick={() => {
            audio.play('ui-click')
            addBot()
          }}
        >
          <Plus />
          <span>Add a bot</span>
          <span className={styles.room}>{room}</span>
        </button>
      ) : <p className={styles.room}>{room}</p>}
    </section>
  )
}
