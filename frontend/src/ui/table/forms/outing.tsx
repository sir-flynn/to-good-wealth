import { money } from '../../../net/money'
import { YesOrNo } from '../../card/YesOrNo'
import styles from '../../card/YesOrNo.module.css'
import text from '../../common/text.module.css'
import { markOf } from '../../passport/Mark'
import { EmptyFrame, PassportStamp } from '../../passport/PassportStamp'
import { alreadyStamped, offerCopy } from '../../logic/cardCopy'
import { Emblem } from '../emblems/Emblem'
import type { EmblemName } from '../emblems/names'
import { Figures } from '../Figures'
import type { FormProps } from '.'

/** An evening out, or somewhere to see: what it costs, and the stamp for it, whose mark is the emblem too. */
export function OutingForm(props: FormProps) {
  const { card, state, me } = props
  const there = Boolean(card.taken) || alreadyStamped(card, me)
  return (
    <YesOrNo
      {...props}
      emblem={<Emblem name={markOf({ name: '', category: card.place?.category }) as EmblemName} />}
      figures={
        <div className={styles.withStamp}>
          <Figures first={{ value: money(card.cost ?? 0), what: card.taken ? 'paid' : 'to pay now' }} />
          <ul className={styles.stamp} data-stamps="small" aria-label={there ? 'Stamped in your passport' : 'It brings a stamp'}>{there ? <PassportStamp stamp={{ name: 'Stamped', category: card.place?.category }} index={0} /> : <EmptyFrame index={1} />}</ul>
        </div>
      }
      more={<p className={text.quiet}>{offerCopy(card, me, state).reward}</p>}
      theirs={(name) => `${name} went, and has it in their passport.`}
    />
  )
}
