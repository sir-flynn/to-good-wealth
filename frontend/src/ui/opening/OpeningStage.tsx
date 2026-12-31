import { money } from '../../net/money'
import type { GameState, Player } from '../../net/protocol'
import { Button } from '../common/Button'
import { ButtonRow } from '../common/ButtonRow'
import { FactList } from '../common/FactList'
import text from '../common/text.module.css'
import { FirstSteps } from '../guide/FirstSteps'
import { noteTold } from '../guide/tips'
import { useTip } from '../guide/useTip'
import { dreamOf } from '../logic/progress'
import { aJob, listOf } from '../logic/words'
import { Stage } from '../turn/Stage'

interface Props { state: GameState; me: Player; onCarryOn: () => void }

/** Who a player is, what they are after and who begins, before their first turn. */
export function OpeningStage({ state, me, onCarryOn }: Props) {
  const [first] = state.players
  const dream = dreamOf(state, me)
  const guiding = useTip('steps', true, state, 'game')
  const carryOn = () => {
    if (guiding) noteTold('steps', true)
    onCarryOn()
  }
  return (
    <Stage title={`You are ${aJob(me.profession)}`} actions={<ButtonRow><Button primary cue="ui-confirm" onClick={carryOn}>Carry on</Button></ButtonRow>}>
      {guiding && <FirstSteps />}
      <FactList
        facts={[
          { label: 'Your pay', value: `${money(me.salary)} a month` },
          { label: 'Left after bills', value: `${money(me.finances.cashflow)} a month` },
          ...(dream ? [{ label: 'Your dream', value: dream.name }] : []),
          { label: 'Goes first', value: `${first.id === me.id ? 'You' : first.name}, drawn at random` },
        ]}
      />
      {state.race && <p className={text.body}>It is a race to {state.race.flag} points. {me.holdings.length > 0 && `You begin with ${listOf(me.holdings.map(({ name }) => name))}${me.holdings.some(({ tied }) => tied) ? ', which you cannot sell in the first five rounds' : ''}. `}Your first 10 are for leaving The Grind.</p>}
    </Stage>
  )
}
