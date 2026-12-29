import { useEffect } from 'react'
import { DREAM_IDS, type ClientMessage, type DreamId, type GameState, type Player } from '../net/protocol'
import { useGame } from '../net/store'
import { type Choice, recall } from '../pieces/picker/choice'

const KEY = 'tgw-dream'

export function rememberDream(dreamId: DreamId) {
  try {
    localStorage.setItem(KEY, dreamId)
  } catch {
    // Storage can be full or blocked; the choice still counts for this game.
  }
}

function recallDream(): DreamId | undefined {
  try {
    const saved = localStorage.getItem(KEY)
    return DREAM_IDS.find((id) => id === saved)
  } catch {
    return undefined
  }
}

/** What to ask for so that somebody new at a table has what they chose last time. Their colour may have gone to somebody else. */
export function usualChoices({ players }: GameState, me: Player, piece: Choice | null, dreamId?: DreamId): ClientMessage[] {
  const messages: ClientMessage[] = []
  if (piece) {
    const taken = players.some((player) => player.id !== me.id && player.colour === piece.colour)
    const colour = taken ? me.colour : piece.colour
    if (piece.piece !== me.piece || colour !== me.colour) messages.push({ type: 'setPiece', piece: piece.piece, colour })
  }
  if (dreamId && dreamId !== me.dreamId) messages.push({ type: 'setDream', dreamId })
  return messages
}

/** Asks once, on taking a seat. Coming back to one, or playing again together, leaves it as it was. */
export function useUsualChoices(state: GameState, me: Player) {
  const newSeat = useGame((game) => game.newSeat)
  const send = useGame((game) => game.send)
  useEffect(() => {
    if (!newSeat) return
    useGame.setState({ newSeat: false })
    usualChoices(state, me, recall(), recallDream()).forEach(send)
  }, [newSeat, send, state, me])
}
