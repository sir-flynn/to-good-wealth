import { money } from '../../../net/money'
import { YesOrNo } from '../../card/YesOrNo'
import text from '../../common/text.module.css'
import { offerCopy } from '../../logic/cardCopy'
import { residencyFacts } from '../../logic/residency'
import { plural } from '../../logic/words'
import { Emblem } from '../emblems/Emblem'
import { Figures } from '../Figures'
import { Rows } from '../Rows'
import type { FormProps } from '.'

/** Rooms in a hotel, by the month. The card's own words are the clue to whether it will come to anything, so they stand first and whole. */
export function StayForm(props: FormProps) {
  const { card, state, me } = props
  const { residency, cost = 0 } = card
  const { reward } = offerCopy(card, me, state)
  return (
    <YesOrNo
      {...props}
      form="offer"
      emblem={<Emblem name="bell" square />}
      paid="each month"
      figures={
        <>
          <Figures first={{ value: money(cost), what: card.taken ? 'each month' : 'to pay now' }} />
          {residency && !card.taken && <Rows rows={[...residencyFacts(residency), { label: 'The longest stay', value: plural(residency.longest, 'month') }]} />}
        </>
      }
      more={reward && <p className={text.quiet}>{reward}</p>}
      theirs={(name) => `${name} has moved in.`}
    />
  )
}
