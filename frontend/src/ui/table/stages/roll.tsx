import { useContext } from 'react'
import { useGame } from '../../../net/store'
import { BeforeRoll } from '../../turn/BeforeRoll'
import { InReel } from '../../turn/InReel'
import { piecesOf } from '../../logic/slips/homes'
import type { StageProps } from './props'

function Roll({ state, me, act, busy }: Omit<StageProps, 'moment'>) {
  const mine = useGame((game) => game.mine)
  return <BeforeRoll state={state} me={me} mine={mine} pieces={piecesOf(state, me, mine)} act={act} busy={busy} />
}

export function RollMoment({ moment, ...props }: StageProps) {
  const Reel = useContext(InReel)
  return Reel ? <Reel key={moment} {...props} /> : <Roll key={moment} {...props} />
}
