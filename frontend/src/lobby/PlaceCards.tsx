import { apart } from '../net/apart'
import { useRef, useState } from 'react'
import { audio } from '../audio'
import type { GameState, Player } from '../net/protocol'
import { useGame } from '../net/store'
import { Icon } from '../ui/common/Icon'
import { PieceSheet } from './PieceRow'
import { Plus } from './Plus'
import styles from './PlaceCards.module.css'
import { SeatCard } from './SeatCard'
import { seatWords } from './seatWords'
import { FEWEST_PLAYERS, MOST_PLAYERS, seatOf } from './starting'
import { useAddBot } from './useAddBot'

const LONG = 11 // letters, past which a name takes two lines

interface Props { state: GameState; me: Player; hosting: boolean }

/** Everybody's place card along the top, in the order that they will keep, and a place for whoever is still to come. */
export function PlaceCards({ state, me, hosting }: Props) {
  const send = useGame((game) => game.send)
  const [opened, setOpened] = useState<string>()
  const [changing, setChanging] = useState(false)
  const list = useRef<HTMLUListElement>(null)
  const { players, hostId } = state
  const addBot = useAddBot(players.length)
  const open = players.find(({ id }) => id === opened)
  const at = open ? players.indexOf(open) : 0
  const free = Math.max(0, MOST_PLAYERS - players.length)
  return (
    <>
      <ul ref={list} className={styles.cards} aria-label="Around the table">
        {players.map((player) => {
          const isMe = player.id === me.id
          const seat = seatOf(player, hostId)
          const words = seatWords(player, seat, isMe)
          return (
            <li key={player.id}>
              <button
                type="button"
                className={styles.card}
                style={{ borderLeftColor: player.colour }}
                aria-haspopup="dialog"
                aria-label={`${apart(player.name)}, ${words}. Look at ${isMe ? 'your' : 'their'} dream and piece`}
                onClick={() => {
                  audio.play('ui-click')
                  setOpened(player.id)
                }}
              >
                <span className={`${styles.name} ${player.name.length > LONG ? styles.long : ''}`}><bdi>{player.name}</bdi></span>
                <span className={styles.words}>{words === 'Ready' && <Icon name="tick" size={14} weight={12} />}{words}</span>
              </button>
            </li>
          )
        })}
        {Array.from({ length: free }, (_, i) => (
          <li key={`free ${i}`}>
            {hosting && i === 0 ? (
              <button
                type="button"
                className={`${styles.card} ${styles.add}`}
                data-next={players.length < FEWEST_PLAYERS || undefined}
                aria-label="Add a bot in a free seat"
                onClick={() => {
                  audio.play('ui-click')
                  addBot()
                }}
              >
                <span className={styles.name}><Plus />Add a bot</span>
                <span className={styles.words}>Free seat</span>
              </button>
            ) : <p className={`${styles.card} ${styles.free}`}><span className={styles.name}>Free seat</span></p>}
          </li>
        ))}
      </ul>
      {open && (
        <SeatCard
          key={open.id}
          state={state}
          player={open}
          seat={at}
          isMe={open.id === me.id}
          onClose={() => setOpened(undefined)}
          onChange={() => {
            setOpened(undefined)
            setChanging(true)
          }}
          onRemove={hosting && open.id !== me.id ? () => {
            audio.play('ui-cancel')
            setOpened(undefined)
            send({ type: 'removePlayer', playerId: open.id })
            list.current?.querySelector('button')?.focus() // their own card goes with them
          } : undefined}
        />
      )}
      {changing && <PieceSheet state={state} me={me} onClose={() => setChanging(false)} />}
    </>
  )
}
