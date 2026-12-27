import { money } from '../../net/money'
import { Decision } from '../turn/Decision'
import type { DecisionProps } from '../turn/Decisions'
import { StayChoice } from './StayChoice'

/** Whether to stay on in a hotel, once there has been a month to judge it by. */
export function StayDecision({ me: { residency: stay }, act, busy }: DecisionProps) {
  if (!stay) return null
  return (
    <Decision title={stay.place.name} detail={`${money(stay.cost)} a month. Stay on, or leave?`} sheet="Your stay">
      {(close) => <StayChoice stay={stay} onStay={close} act={act} busy={busy} />}
    </Decision>
  )
}
