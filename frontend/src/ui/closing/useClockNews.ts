import { useContext, useEffect } from 'react'
import type { GameState } from '../../net/protocol'
import { useGame } from '../../net/store'
import { clockJustStarted, LAST_LAP } from '../logic/closing'
import { LastQuestion } from './Backing'
import { SeenDreams } from './SeenDreams'

/** Whether this player has yet to be told that the last lap has been called. It waits until they have read it. */
export function useClockNews(state: GameState) {
  const [seen, setSeen] = useContext(SeenDreams)
  const near = useGame(({ status }) => status === 'open') && Boolean(state.closing && state.quarters?.length)
  useEffect(() => { if (near) LastQuestion.fetch() }, [near]) // only while there is a line: a part that fails to come has the page reload
  return { started: clockJustStarted(state, seen), readClock: () => setSeen([...seen, LAST_LAP]) }
}
