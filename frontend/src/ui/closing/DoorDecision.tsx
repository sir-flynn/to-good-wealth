import { AnswerButton } from '../common/AnswerButton'
import { ButtonRow } from '../common/ButtonRow'
import text from '../common/text.module.css'
import { doorWords } from '../logic/door'
import { Decision } from '../turn/Decision'
import type { DecisionProps } from '../turn/Decisions'

/** Whether to walk out of The Grind while the door is open. It asks again each turn. */
export function DoorDecision({ state, me, act, busy }: DecisionProps) {
  const { go, stay } = doorWords(state, me)
  return (
    <Decision title="The door is open" detail="You may walk out of The Grind now, or stay and earn your way out." sheet="The door is open">
      {(close) => (
        <>
          <p className={text.body}>Somebody has propped open the door of The Grind. Nobody is going to stop you.</p>
          <ButtonRow>
            <AnswerButton label="Walk out now" detail={go} short={0} busy={busy} onClick={() => act({ type: 'goNow' })} />
            <AnswerButton label="Stay for now" detail={stay} short={0} busy={busy} onClick={close} />
          </ButtonRow>
        </>
      )}
    </Decision>
  )
}
