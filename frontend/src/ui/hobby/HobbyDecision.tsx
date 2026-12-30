import { Button } from '../common/Button'
import { ButtonRow } from '../common/ButtonRow'
import text from '../common/text.module.css'
import { money } from '../../net/money'
import { giveUpValue } from '../logic/hobby'
import { Decision } from '../turn/Decision'
import type { DecisionProps } from '../turn/Decisions'

/** Whether to keep something up once it has given all it had to give. It is asked once. After that the button is under Money and loans. */
export function HobbyDecision({ me: { hobby }, act, busy }: DecisionProps) {
  if (!hobby) return null
  return (
    <Decision title={`Your hobby: ${hobby.name}`} detail={`${money(hobby.monthly)} a payday. Keep it up, or stop?`} sheet={hobby.name}>
      {(close) => (
        <>
          <p className={text.body}>{hobby.gives}</p>
          <p className={text.quiet}>Whatever it has given you already is yours. It goes on costing {money(hobby.monthly)} each payday until you give it up. {giveUpValue(hobby)}</p>
          <ButtonRow>
            <Button onClick={close}>Keep it up</Button>
            <Button cue="ui-cancel" disabled={busy} onClick={() => act({ type: 'giveUp' })}>Give it up</Button>
          </ButtonRow>
        </>
      )}
    </Decision>
  )
}
