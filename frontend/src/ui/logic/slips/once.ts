import type { GameState } from '../../../net/protocol'
import { tell, tellEach, type Told } from '../telling'

/** Storage throws in some private windows, where the worst that can happen is being told again. */
export function recall<T>(key: string): T | null {
  try {
    return JSON.parse(sessionStorage.getItem(key) ?? 'null') as T | null
  } catch {
    return null
  }
}

export function remember(key: string, told: unknown) {
  try {
    sessionStorage.setItem(key, JSON.stringify(told))
  } catch {
    // Nothing to do: see recall.
  }
}

type Turn = Pick<GameState, 'code' | 'turnNo'>

/** What is told on one turn of a game and no more, for whoever only asks. `useOncePerGame` is what remembers that it was. */
export const isOnce = (key: string, wanted: boolean, { code, turnNo }: Turn): boolean => tell(recall<Told>(key), wanted, { code, turnNo }).show
export const whichOnce = (key: string, ids: string[], { code, turnNo }: Turn): string[] => tellEach(recall<Record<string, Told>>(key) ?? {}, ids, { code, turnNo }).show
