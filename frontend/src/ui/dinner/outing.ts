import { create } from 'zustand'
import type { GameState, Mine } from '../../net/protocol'
import { goToDinner, leaveDinner } from '../../scene/skyDinner/evening'
import { type Around, callHome, isAtLeisure } from '../../scene/world/when'

interface Outing {
  /** The evening whose car comes as soon as nothing at the table is in the way. */
  waits: string | null
  /** The evening that is shown as a picture. */
  picture: string | null
  /** They were on their way, and it could not be made. */
  broken: boolean
}

/** What this page still has to do about going to dinner. The scene says how far they have come: see `evening.ts` there. */
export const useOuting = create<Outing>()(() => ({ waits: null, picture: null, broken: false }))

/** The evening that was accepted between two states, which only a page that had the invitation can tell. One that was opened since begins nothing by itself. */
export const acceptedIn = (before: Mine | null, now: Mine | null): string | null =>
  before?.dinner?.invitation && before.dinner.invitation.id === now?.dinner?.table?.id ? now.dinner.table.id : null

export const isAlone = ({ players }: Pick<GameState, 'players'>, myId: string) => !players.some(({ id, bot, connected }) => id !== myId && !bot && connected)

/** Whether the car may come now: at once among bots, which do not mind waiting, and otherwise when nothing at the table is theirs to do. */
export function mayLeave(state: GameState, myId: string, around: Around, now: number): boolean {
  if (!isAlone(state, myId)) return isAtLeisure(state, myId, around)
  return !around.busy && !around.reading && !around.absent && !state.pause && callHome(state, myId, now, null) === null
}

/** They asked to go, so it is at once. If something has the camera, the car waits for it. */
export function goUp(id: string) {
  useOuting.setState({ waits: goToDinner(id) ? null : id })
}

export const seePicture = (picture: string) => useOuting.setState({ picture, broken: false })

/** They would sooner stay. The chairs are still there on their next turn. */
export function stayHere() {
  useOuting.setState({ waits: null })
  leaveDinner()
}
