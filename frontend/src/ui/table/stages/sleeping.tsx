import { SleepingStage } from '../../sleeping/SleepingStage'
import type { StageProps } from './props'

export const SleepingMoment = ({ state, question, waiting, act, busy, moment }: StageProps) => question && state.card && (
  <SleepingStage key={moment} question={question} card={state.card} waiting={waiting} act={act} busy={busy} />
)
