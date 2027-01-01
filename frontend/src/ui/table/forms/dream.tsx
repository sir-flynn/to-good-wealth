import { dreamHere } from '../../../net/dreamHere'
import { money } from '../../../net/money'
import { DreamEmblem } from '../../card/DreamEmblem'
import { DreamNote } from '../../card/DreamNote'
import { DreamReserve } from '../../card/DreamReserve'
import { useDreamInView } from '../../card/useDreamInView'
import { YesOrNo } from '../../card/YesOrNo'
import { stageNews } from '../../logic/closing'
import { dreamGap, dreamOf } from '../../logic/progress'
import { plural } from '../../logic/words'
import { Emblem } from '../emblems/Emblem'
import { Figures } from '../Figures'
import { Rows } from '../Rows'
import type { FormProps } from '.'

/** The picture whole, what is still to pay and the stamps that it takes. Whoever cannot buy it today may put a part of the price down. */
export function DreamForm(props: FormProps) {
  const { card, state, me, act, busy } = props
  useDreamInView(card, state)
  const dreamId = dreamHere(state)
  const dream = dreamOf(state, me)
  const gap = dream && dreamGap(me, dream)
  const first = { value: money(card.cost ?? 0), what: card.taken ? 'paid' : me.reserved ? 'still to pay' : gap?.cash ? 'to pay' : 'to pay now' }
  return (
    <YesOrNo
      {...props}
      form={gap && (gap.cash || gap.stamps) ? 'offer' : 'deal'} // there is more to say then, and the picture stands beside the title
      emblem={dreamId ? <DreamEmblem dreamId={dreamId} won={card.taken} /> : <Emblem name="picture" />}
      paid="paid"
      figures={
        <>
          <Figures first={first} />
          {dream && <Rows rows={[{ label: 'Stamps', value: `${me.stamps.length} of ${dream.stamps}` }]} />}
        </>
      }
      more={<DreamNote card={card} state={state} me={me} />}
      theirs={(name) => [`${name} won their dream.`, state.closing && stageNews(state, me)].filter(Boolean).join(' ')}
      yes={`Buy ${card.title}`}
      lacking={gap?.stamps ? `${plural(gap.stamps, 'stamp')} short` : null}
      between={card.reserve && <DreamReserve reserve={card.reserve} me={me} act={act} busy={busy} />}
    />
  )
}
