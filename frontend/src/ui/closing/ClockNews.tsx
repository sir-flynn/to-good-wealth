import type { GameState, Player } from '../../net/protocol'
import { Icon } from '../common/Icon'
import text from '../common/text.module.css'
import { lastRoundWords, turnsLeft } from '../logic/closing'
import { forTheTable } from '../logic/dreamNews'
import { scoreOf } from '../logic/standings'
import { TableNews } from './TableNews'

/** Who or what began the last lap. */
function calledBy(state: GameState, me: Player): { title: string; subtitle: string } {
  const { why, firstId = '' } = state.closing ?? {}
  if (why === 'called') return { title: 'Time has been called', subtitle: 'Everybody agreed. This is the last lap.' }
  if (why !== 'flag') return { title: 'The last lap', subtitle: 'It has been a long evening.' }
  const first = scoreOf(state, firstId)
  const points = first ? `, with ${first.total} points` : ''
  return firstId === me.id
    ? { title: 'You reached the flag', subtitle: `Before anybody else${points}.` }
    : { title: `${first?.name ?? 'Somebody'} reached the flag`, subtitle: `The last lap begins${points && `. They have ${first?.total} points`}.` }
}

/** The last lap has begun, which nobody should miss: who began it, what still counts and how long there is. */
export function ClockNews({ state, me, onCarryOn }: { state: GameState; me: Player; onCarryOn: () => void }) {
  const after = lastRoundWords(state, me)
  const done = turnsLeft(state, me) === 0
  return (
    <TableNews
      {...calledBy(state, me)} emblem={<span data-on="dusk" className={text.note}><Icon name="flag" size={96} /></span>}
      goal={`${(state.closing?.left ?? 0) > 1 ? `Finish this round, then ${after}` : `Now ${after}`}. The most points wins, whoever got there first.`}
      about={`${done ? 'You have had your last turn. Whatever you paid for on it still counts.' : 'Whatever you pay for on your last turn still counts.'} ${state.quarters?.length ? 'What cash is left can still win you a quarter at the very end.' : 'Cash in hand does not.'}`} facts={forTheTable(state, me)} onCarryOn={onCarryOn}
    />
  )
}
