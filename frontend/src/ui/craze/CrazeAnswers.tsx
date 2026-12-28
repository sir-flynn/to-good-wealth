import type { CrazeCard, GameState, Player } from '../../net/protocol'
import { BorrowRest } from '../afford/BorrowRest'
import { GapNote } from '../afford/GapNote'
import { AnswerButton } from '../common/AnswerButton'
import { ButtonRow } from '../common/ButtonRow'
import { shortfall } from '../logic/borrowing'
import type { ActionSender } from '../turn/useAction'

interface Props extends ActionSender { face: CrazeCard; state: GameState; me: Player }

/** Every answer looks alike, with what it pays or costs beneath it. One the player cannot afford keeps its place and says how much is missing. */
export function CrazeAnswers({ face, state, me, act, busy }: Props) {
  const price = Math.max(0, ...face.answers.map(({ cash }) => -cash))
  const gap = shortfall(price, me, state)
  return (
    <ButtonRow note={gap && <GapNote gap={gap} me={me} price={price} />}>
      {face.answers.map(({ label, detail, cash }, option) => (
        <AnswerButton key={label} label={label} detail={detail} short={-cash - me.cash} busy={busy} onClick={() => act({ type: 'answer', option })} />
      ))}
      {gap && <BorrowRest gap={gap} state={state} me={me} act={act} busy={busy} />}
    </ButtonRow>
  )
}
