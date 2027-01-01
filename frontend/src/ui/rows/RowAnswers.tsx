import type { RowCard } from '../../net/protocol'
import { Choices } from '../affairs/Choices'
import { AnswerButton } from '../common/AnswerButton'
import { answerPrice } from '../logic/rows'
import type { ActionSender } from '../turn/useAction'

/** Every answer looks alike, with what it brings or costs beneath it. None is ever out of reach, since all of them are paid for later. */
export function RowAnswers({ face: { rowId, answers }, act, busy }: ActionSender & { face: RowCard }) {
  return (
    <Choices>
      {answers.map((answer, option) => (
        <AnswerButton key={answer.label} label={answer.label} detail={answerPrice(answer)} busy={busy} onClick={() => act({ type: 'answer', option, ref: rowId })} />
      ))}
    </Choices>
  )
}
