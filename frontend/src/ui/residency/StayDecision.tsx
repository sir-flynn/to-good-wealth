import { money } from '../../net/money'
import { INSIDE, Picture } from '../table/stages/dealt'
import { Decision } from '../turn/Decision'
import type { DecisionProps } from '../turn/Decisions'
import { stayKey, useSettled } from '../turn/settled'

/** Whether to stay on in a hotel, once there has been a month to judge it by. */
export function StayDecision({ state, me: { residency: stay, taxes }, act, busy }: DecisionProps) {
  const settled = useSettled((all) => all.stay)
  if (!stay) return null
  const key = stayKey(state, stay)
  const detail = settled === key ? `Staying on. ${money(stay.cost)} at your next payday.` : `${money(stay.cost)} a month. Stay on, or leave?`
  return (
    <Decision title={`Your hotel: ${stay.place.name}`} detail={detail} sheet="Your stay" emblem={<Picture name="bell" />}>
      {(close) => (
        <INSIDE.Stay
          stay={stay}
          abroad={taxes?.abroad}
          onStay={() => {
            useSettled.setState({ stay: key })
            close()
          }}
          act={act}
          busy={busy}
        />
      )}
    </Decision>
  )
}
