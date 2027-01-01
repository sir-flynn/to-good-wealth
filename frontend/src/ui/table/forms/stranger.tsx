import { money } from '../../../net/money'
import { LeaveIt } from '../../affairs/Choice'
import { Told } from '../../affairs/Told'
import styles from '../../affairs/Told.module.css'
import { useCashCheck } from '../../afford/useCashCheck'
import { ApproachChoice } from '../../approach/ApproachChoice'
import { ApproachFacts } from '../../approach/ApproachFacts'
import text from '../../common/text.module.css'
import { CardTip } from '../../guide/CardTip'
import { clueFacts, verdict } from '../../logic/approach'
import { cardMoves } from '../../logic/cardMoves'
import { capital } from '../../logic/relying'
import { Figures } from '../Figures'
import { Rows } from '../Rows'
import type { FormProps } from '.'

/** A stranger with an offer, and what it was once it has been answered. Nothing on it says which of its facts to go by. */
export function StrangerForm(props: FormProps) {
  const { card, state, me, act, busy } = props
  const { approach, cost = 0 } = card
  const moves = cardMoves(card, state, me)
  const check = useCashCheck({ price: moves.accept ? cost : 0, me })
  if (!approach) return null
  const { reveal, fee, pays, check: looked } = approach
  const rows = clueFacts(approach).map((fact, i) => (approach.clues[i].key === 'promise' ? { ...fact, label: 'They say it is', value: capital(approach.clues[i].text) } : fact)) // the sum itself stands above them as a figure
  return (
    <Told
      form={reveal ? 'report' : 'offer'}
      from={props}
      tale={card.body}
      figures={!reveal && <Figures first={{ value: money(cost), what: 'to pay now' }} second={{ value: money(pays), what: 'they say you get back' }} />}
      facts={!reveal && <Rows rows={rows} />}
      rule={moves.accept && !looked && fee <= me.cash && <p>Not sure? Somebody can look the firm up. They are right about nine times in ten.</p>}
      news={reveal?.kind ?? looked?.title}
      asks={<ApproachChoice card={card} approach={approach} state={state} me={me} act={act} busy={busy}><LeaveIt label={moves.finish} act={act} busy={busy} /></ApproachChoice>}
    >
      {reveal && <p className={text.note}>{verdict(card)}</p>}
      {(reveal || looked) && <ApproachFacts card={card} approach={approach} found />}
      {check}
      <div className={styles.tip} data-on="dusk"><CardTip card={card} state={state} me={me} moves={moves} /></div>
    </Told>
  )
}
