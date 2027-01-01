import { useEffect } from 'react'
import type { GameState, Player } from '../../net/protocol'
import { useGame } from '../../net/store'
import { reportsOf } from '../logic/investing'
import { piecesOf } from '../logic/slips/homes'
import { noteRead, readIn, readNews, useRead } from '../logic/slips/read'
import { isNew } from './pages'

/** The companies that have published something since this player last had the folder open. */
export function useUnread(state: GameState) {
  const myId = useGame((game) => game.myId)
  const { reports } = useRead((all) => readIn(all, state, state.players.find(({ id }) => id === myId)))
  return (state.companies ?? []).filter((company) => isNew(reports, company))
}

/** All that the folder says has been read once it is open, and so have the slips on it, whoever's turn it is. */
export function useReads(state: GameState, me: Player) {
  const reports = reportsOf(state)
  const told = piecesOf({ ...state, phase: 'roll', turnId: me.id }, me, null).filter(({ on }) => on === 'shares')
  useEffect(() => {
    noteRead(state, me, () => ({ reports }))
    readNews(state, me, told)
  }, [[...reports, ...told.map(({ words }) => words)].join()])
}
