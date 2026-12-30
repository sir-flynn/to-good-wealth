import type { Player, TaxReturn } from '../../net/protocol'
import { AnswerButton } from '../common/AnswerButton'
import { ButtonRow } from '../common/ButtonRow'
import { returnDetails } from '../logic/tax'
import type { ActionSender } from '../turn/useAction'
import { TaxAnswers } from './TaxAnswers'

interface Props extends ActionSender { figures: TaxReturn; me: Player }

/** The three things anybody has ever done with a brown envelope. */
export function ReturnAnswers({ figures, me, act, busy }: Props) {
  const answer = (option: number) => act({ type: 'answer', option })
  return (
    <ButtonRow>
      <TaxAnswers me={me} {...figures} labels={['Send it and pay', 'Send it, and ask for time']} busy={busy} onAnswer={answer} />
      <AnswerButton label="Deal with it later" detail={returnDetails(figures)[2]} short={0} busy={busy} onClick={() => answer(2)} />
    </ButtonRow>
  )
}
