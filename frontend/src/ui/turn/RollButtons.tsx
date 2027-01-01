import type { GameState, Player } from '../../net/protocol'
import { Button } from '../common/Button'
import { ButtonRow } from '../common/ButtonRow'
import { FlyButton } from '../hobby/FlyButton'
import { caseToAnswer } from '../logic/decisions'
import { diceChoices } from '../logic/dice'
import type { ActionSender } from './useAction'

export const CASE_FIRST = 'Answer the case first. Then you can roll.'

/** The dice under the news of a turn, in the old frame and in the reel. */
export function RollButtons({ state, me, act, busy }: ActionSender & { state: GameState; me: Player }) {
  const choices = diceChoices(me)
  const sued = Boolean(caseToAnswer(state, me)) // the server waits for an answer before the dice
  return (
    <ButtonRow note={sued && CASE_FIRST}>
      {choices.map((dice, i) => (
        <Button key={dice} primary={i === 0 && !sued} cue="dice-shake" disabled={busy} aria-disabled={sued || undefined} onClick={() => act({ type: 'roll', dice })}>
          {me.boostTurns > 0 ? `Roll ${dice}` : dice === 1 ? 'Roll the die' : 'Roll the dice'}
        </Button>
      ))}
      <FlyButton state={state} me={me} act={act} busy={busy} closed={sued} />
    </ButtonRow>
  )
}
