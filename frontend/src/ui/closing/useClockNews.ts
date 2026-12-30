import { useContext } from 'react'
import type { GameState } from '../../net/protocol'
import { clockJustStarted, COUNTDOWN } from '../logic/closing'
import { SeenDreams } from './SeenDreams'

/** Whether this player has yet to be told that the countdown began without a dream. It waits until they have read it. */
export function useClockNews(state: GameState) {
  const [seen, setSeen] = useContext(SeenDreams)
  return { started: clockJustStarted(state, seen), readClock: () => setSeen([...seen, COUNTDOWN]) }
}
