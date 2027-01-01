import { money } from '../../../net/money'
import { YesOrNo } from '../../card/YesOrNo'
import text from '../../common/text.module.css'
import { offerCopy } from '../../logic/cardCopy'
import { Emblem } from '../emblems/Emblem'
import { Figures } from '../Figures'
import { Rows } from '../Rows'
import type { FormProps } from '.'

/** Something for a good cause: what it costs, and what the cause gets. */
export function GivingForm(props: FormProps) {
  const { card, state, me } = props
  const { cost = 0, gift, taken } = card
  return (
    <YesOrNo
      {...props}
      emblem={<Emblem name="jar" />}
      figures={
        <>
          <Figures first={{ value: money(cost), what: taken ? 'given' : 'to pay now' }} />
          {gift && <Rows rows={[{ label: 'Tax relief', value: money(gift - cost) }, { label: taken ? 'The cause got' : 'The cause gets', value: money(gift), strong: true }]} />}
        </>
      }
      more={<p className={text.quiet}>{offerCopy(card, me, state).reward}</p>}
      unmoved="You do not have it to spare today, and nobody is counting."
      theirs={(name) => `${name} gave it.`}
    />
  )
}
