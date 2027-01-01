import { useGame } from '../../../net/store'
import { BeforeRoll } from '../../turn/BeforeRoll'
import { piecesOf } from '../../logic/slips/homes'
import type { StageProps } from './props'

function Roll({ state, me, act, busy }: Omit<StageProps, 'moment'>) {
  const mine = useGame((game) => game.mine)
  return <BeforeRoll state={state} me={me} mine={mine} pieces={piecesOf(state, me, mine)} act={act} busy={busy} />
}

export const RollMoment = ({ moment, ...props }: StageProps) => <Roll key={moment} {...props} />
