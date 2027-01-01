import { money } from '../../../net/money'
import { useTight } from '../../card/useTight'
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
  const low = useTight().low || cost > me.cash
  const [bill, ...facts] = residency ? residencyFacts(residency) : []
  const rows = residency && !card.taken && <Rows rows={[{ ...bill, label: 'The bill', value: bill.label }, ...facts, { label: 'The longest stay', value: plural(residency.longest, 'month') }]} />
  const { reward } = offerCopy(card, me, state)
  return (
    <YesOrNo
      {...props}
      form="offer"
      emblem={<Emblem name="bell" square />}
      figures={
        <>
          <Figures first={{ value: money(cost), what: card.taken ? 'each month' : 'to pay now' }} />
          {!low && rows}
        </>
      }
      more={<>{low && rows}{reward && <p className={text.quiet}>{reward}</p>}</>} // where there is little room, the clue matters more
    />
  )
}
