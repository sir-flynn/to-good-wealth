import { money } from '../../../net/money'
import { YesOrNo } from '../../card/YesOrNo'
import text from '../../common/text.module.css'
import { offerCopy } from '../../logic/cardCopy'
import { Emblem } from '../emblems/Emblem'
import { Figures } from '../Figures'
import type { FormProps } from '.'

/** Something for a good cause: what it costs, and what the cause gets. */
export function GivingForm(props: FormProps) {
  const { card, state, me } = props
  const { cost = 0, gift, taken } = card
  return (
    <YesOrNo
      {...props}
      emblem={<Emblem name="jar" />}
      paid="given"
      figures={<Figures first={{ value: money(cost), what: taken ? 'given' : 'to pay now' }} second={gift ? { value: money(gift), what: taken ? 'the cause got' : 'the cause gets' } : undefined} />}
      more={<p className={text.quiet}>{gift ? 'The rest of what the cause gets is tax relief. ' : ''}{offerCopy(card, me, state).reward}</p>}
      unmoved="You do not have it to spare today, and nobody is counting."
      theirs={(name) => `${name} gave it.`}
    />
  )
}
