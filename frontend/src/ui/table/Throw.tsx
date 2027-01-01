import type { StageProps } from './stages/props'
import { caseToAnswer } from '../logic/decisions'
import { diceChoices } from '../logic/dice'
import { CASE_FIRST } from '../turn/RollButtons'
import { liesFlat } from './aside'
import { DiceBlock } from './DiceBlock'
import { usePlaces } from './usePlaces'

/** The dice of this player's own turn. */
export function Throw({ state, me, act, busy }: Pick<StageProps, 'state' | 'me' | 'act' | 'busy'>) {
  const sued = Boolean(caseToAnswer(state, me)) // the server waits for an answer before the dice
  const { places: { form }, width } = usePlaces()
  return <DiceBlock flat={form === 'upright' || (form === 'side' && liesFlat(width))} choices={diceChoices(me)} busy={busy} shut={sued ? CASE_FIRST : null} onRoll={(dice) => act({ type: 'roll', dice })} />
}
