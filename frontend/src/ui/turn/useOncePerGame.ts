import { useEffect, useMemo } from 'react'
import type { GameState } from '../../net/protocol'
import { recall, remember } from '../logic/slips/once'
import { tell, tellEach, type Told } from '../logic/telling'

// What is told is read once a turn, so that it stays on screen for all of it. What to remember starts from what is stored by then, since a turn
// goes on after its news: writing what was known when it began would forget the telling.

/** Whether to say something that is worth saying on one turn of a game and no more, for whatever stays on screen from one turn to the next too. */
export function useOncePerGame(key: string, wanted: boolean, { code, turnNo }: GameState): boolean {
  const told = useMemo(() => recall<Told>(key), [key, code, turnNo])
  useEffect(() => remember(key, tell(recall<Told>(key), wanted, { code, turnNo }).told), [key, wanted, code, turnNo])
  return tell(told, wanted, { code, turnNo }).show
}

/** The same for any number of things, each with an id of its own: those that are news on this turn. */
export function useOnceEach(key: string, ids: string[], { code, turnNo }: GameState): string[] {
  const told = useMemo(() => recall<Record<string, Told>>(key) ?? {}, [key, code, turnNo])
  const wanted = JSON.stringify(ids) // the same ids come in a new list each time
  useEffect(() => remember(key, tellEach(recall<Record<string, Told>>(key) ?? {}, JSON.parse(wanted) as string[], { code, turnNo }).told), [key, wanted, code, turnNo])
  return tellEach(told, ids, { code, turnNo }).show
}
