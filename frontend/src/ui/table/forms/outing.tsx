import { money } from '../../../net/money'
import { StampDue } from '../../card/StampDue'
import { YesOrNo } from '../../card/YesOrNo'
import text from '../../common/text.module.css'
import { alreadyStamped, offerCopy } from '../../logic/cardCopy'
import { Emblem } from '../emblems/Emblem'
import { emblemOf } from '../emblems/names'
import { Figures } from '../Figures'
import type { FormProps } from '.'

/** An evening out, or somewhere to see: what it costs, and the stamp for it. */
export function OutingForm(props: FormProps) {
  const { card, state, me } = props
  const had = alreadyStamped(card, me) && !card.taken
  const price = <Figures first={{ value: money(card.cost ?? 0), what: card.taken ? 'paid' : 'to pay now' }} />
  return (
    <YesOrNo
      {...props}
      emblem={<Emblem name={emblemOf(card)} />}
      paid="paid"
      figures={card.place ? <StampDue category={card.place.category} there={had || Boolean(card.taken)} words={card.taken ? 'Stamped' : had ? 'You have it' : 'A stamp'}>{price}</StampDue> : price}
      more={<p className={text.quiet}>{offerCopy(card, me, state).reward}</p>}
      theirs={(name) => `${name} went, and has it in their passport.`}
    />
  )
}
