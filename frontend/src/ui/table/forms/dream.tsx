import { dreamHere } from '../../../net/dreamHere'
import { money } from '../../../net/money'
import { DreamEmblem } from '../../card/DreamEmblem'
import { DreamNote } from '../../card/DreamNote'
import { DreamOffer } from '../../card/DreamOffer'
import { useDreamInView } from '../../card/useDreamInView'
import { useTight } from '../../card/useTight'
import { YesOrNo } from '../../card/YesOrNo'
import { stageNews } from '../../logic/closing'
import { dreamGap, dreamOf } from '../../logic/progress'
import { Figures } from '../Figures'
import { Rows } from '../Rows'
import type { FormProps } from '.'

/** The picture whole, what is still to pay and the stamps that it takes. Whoever cannot buy it today may put a part of the price down. */
export function DreamForm(props: FormProps) {
  const { card, state, me } = props
  useDreamInView(card, state)
  const dreamId = dreamHere(state)
  const dream = dreamOf(state, me)
  const gap = dream && dreamGap(me, dream)
  const low = useTight().low || (card.cost ?? 0) > me.cash
  const stamps = dream && <Rows rows={[{ label: 'Stamps', value: `${me.stamps.length} of ${dream.stamps}` }]} />
  const first = { value: money(card.cost ?? 0), what: card.taken ? 'paid' : me.reserved ? 'still to pay' : 'to pay' }
  return (
    <YesOrNo
      {...props}
      form={gap?.stamps ? 'offer' : undefined} // there is more to say then
      emblem={dreamId && <DreamEmblem dreamId={dreamId} won={card.taken} />}
      figures={
        <>
          <Figures first={first} />
          {!low && stamps}
        </>
      }
      first={card.taken && state.closing && <p>{stageNews(state, me)}</p>}
      more={<>{low && stamps}<DreamNote card={card} state={state} me={me} /></>} // where there is little room, the words matter more
      answers={(no) => <DreamOffer {...props}>{no}</DreamOffer>}
    />
  )
}
