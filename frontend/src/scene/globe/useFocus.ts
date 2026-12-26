import { useMemo } from 'react'
import type { Dream, GameState } from '../../net/protocol'
import { useGame } from '../../net/store'
import type { Spot } from '../spaces'
import { useBoard, useBoardBusy } from '../store'

export interface Focus { name: string; lat: number; lng: number }

const dreamAt = (state: GameState, dreamId: string | undefined): Dream | null =>
  state.dreams.find(d => d.id === dreamId) ?? null

/** A tapped space with a real place behind it, or one of the dreams. */
function atSpace(state: GameState, { ring, pos }: Spot): Focus | null {
  const space = state[ring][pos]
  return space.place ?? dreamAt(state, space.dreamId)
}

function onTheCard(state: GameState): Focus | null {
  if (!state.card) return null
  if (state.card.place) return state.card.place
  if (state.card.kind !== 'dream') return null
  const player = state.players.find(p => p.id === state.turnId)
  return dreamAt(state, player && state.outer[player.pos]?.dreamId)
}

/** The place the globe should show: a space the player tapped, or else the place on the card once the piece has arrived. */
export function useFocus(): Focus | null {
  const state = useGame(s => s.state)
  const busy = useBoardBusy()
  const tapped = useBoard(s => s.tapped)
  const picked = state && ((tapped && atSpace(state, tapped)) ?? (busy ? null : onTheCard(state)))
  const { name, lat, lng } = picked ?? {}
  // every message from the server brings new objects, so compare by value
  return useMemo(
    () => (name !== undefined && lat !== undefined && lng !== undefined ? { name, lat, lng } : null),
    [name, lat, lng],
  )
}
