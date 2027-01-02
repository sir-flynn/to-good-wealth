import { create } from 'zustand'
import { createConnection, type ConnectionState } from './connection'
import type { ClientMessage, GameState, Player } from './protocol'

interface GameStore extends ConnectionState {
  send: (message: ClientMessage) => void
  clearError: () => void
  clearWarning: () => void
}

export const useGame = create<GameStore>((set) => ({
  status: 'idle',
  state: null,
  mine: null,
  letters: null,
  happened: [],
  myId: null,
  bed: null,
  newSeat: false,
  error: null,
  warning: null,
  send: (message) => connection.send(message),
  clearError: () => set({ error: null }),
  clearWarning: () => set({ warning: null }),
}))

const connection = createConnection(useGame.setState)

/** Called once when the app loads: goes back to a game in progress, if there is one. */
export const startConnection = connection.start

const playerIn = (state: GameState | null, id: string | null | undefined): Player | null =>
  state?.players.find((player) => player.id === id) ?? null

export const useMe = () => useGame(({ state, myId }) => playerIn(state, myId))

/** True while the game is waiting for this player, on their own turn or to answer a card. */
export const useMyMove = () =>
  useGame(({ state, myId }) => {
    if (!state || !myId) return false
    if (state.phase === 'card') return state.waiting.includes(myId)
    return (state.phase === 'roll' || state.phase === 'choose') && state.turnId === myId
  })
