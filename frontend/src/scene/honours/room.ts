import { create } from 'zustand'
import type { GameState } from '../../net/protocol'

/** Who is on the cushion, for as long as the ceremony lasts, so that the sheet on an upright phone folds away from in front of it. */
export const useCeremony = create<{ playerId: string | null }>()(() => ({ playerId: null }))

export const endRoom = () => useCeremony.setState({ playerId: null })

/** Whether the sheet folds for it. Never for somebody whom the table is waiting on, unless the ceremony is their own. */
export function makesRoom({ turnId, waiting, call, pause, phase }: GameState, myId: string, honouredId: string | null): boolean {
  if (!honouredId || phase === 'over' || call?.waiting.includes(myId) || (pause && !pause.on)) return false
  return honouredId === myId || (turnId !== myId && !waiting.includes(myId))
}
