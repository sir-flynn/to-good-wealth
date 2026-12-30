import { useEffect, useMemo } from 'react'
import type { GameState } from '../../net/protocol'
import { tell, type Told } from '../logic/telling'

/** Storage throws in some private windows, where the worst that can happen is being told again. */
function recall<T>(key: string): T | null {
  try {
    return JSON.parse(sessionStorage.getItem(key) ?? 'null') as T | null
  } catch {
    return null
  }
}

function remember(key: string, told: string) {
  try {
    sessionStorage.setItem(key, told)
  } catch {
    // Nothing to do: see recall.
  }
}

/** Whether to say something that is worth saying on one turn of a game and no more. Memory is read again each turn, for whatever stays on screen from one to the next. */
export function useOncePerGame(key: string, wanted: boolean, game: GameState): boolean {
  const told = useMemo(() => recall<Told>(key), [key, game.code, game.turnNo])
  const { show, told: now } = tell(told, wanted, game)
  const next = JSON.stringify(now)
  useEffect(() => remember(key, next), [key, next])
  return show
}

/** The same for any number of things, each with an id of its own: those that are news on this turn. */
export function useOnceEach(key: string, ids: string[], game: GameState): string[] {
  const told = useMemo(() => recall<Record<string, Told>>(key) ?? {}, [key, game.code, game.turnNo])
  const each = ids.map((id) => ({ id, ...tell(told[id] ?? null, true, game) }))
  const next = JSON.stringify({ ...told, ...Object.fromEntries(each.map(({ id, told: now }) => [id, now])) })
  useEffect(() => remember(key, next), [key, next])
  return each.filter(({ show }) => show).map(({ id }) => id)
}
