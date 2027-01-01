import { formOf } from '../../logic/formOf'
import { FORMS } from '../forms'
import type { StageProps } from './props'

/** Any other card, in the form that suits it. */
export function CardMoment({ state, me, act, busy, moment }: StageProps) {
  if (!state.card) return null
  const Form = FORMS[formOf(state.card, state)]
  return <Form key={moment} card={state.card} state={state} me={me} act={act} busy={busy} />
}
