import text from '../common/text.module.css'
import { money } from '../../net/money'
import { giveUpValue } from '../logic/hobby'
import { Answers } from '../table/Answers'
import { Picture } from '../table/stages/dealt'
import { Decision } from '../turn/Decision'
import type { DecisionProps } from '../turn/Decisions'

/** Whether to keep something up once it has given all it had to give. It is asked once. After that the button is in the bank book. */
export function HobbyDecision({ me: { hobby }, act, busy }: DecisionProps) {
  if (!hobby) return null
  return (
    <Decision title={`Your hobby: ${hobby.name}`} detail={`${money(hobby.monthly)} a payday. Keep it up, or stop?`} sheet={hobby.name} emblem={<Picture name={hobby.id === 'bees' ? 'bee' : 'cups'} />} answers={(close) => <Answers busy={busy} answers={[{ label: 'Keep it up', onPress: close }, { label: 'Give it up', cue: 'ui-cancel', onPress: () => act({ type: 'giveUp' }) }]} />}>
      <p className={text.body}>{hobby.gives}</p>
      <p>Whatever it has given you already is yours. It goes on costing {money(hobby.monthly)} each payday until you give it up. {giveUpValue(hobby)}</p>
    </Decision>
  )
}
