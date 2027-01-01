import { Besides, isSunk } from '../../affairs/Besides'
import { readingOf } from '../../affairs/reading'
import { Done, Told } from '../../affairs/Told'
import styles from '../../affairs/Told.module.css'
import { useCashCheck } from '../../afford/useCashCheck'
import { ApproachChoice } from '../../approach/ApproachChoice'
import { ApproachFacts } from '../../approach/ApproachFacts'
import { strangerRows } from '../../approach/strangerRows'
import { HardshipNote } from '../../card/HardshipNote'
import { Button } from '../../common/Button'
import text from '../../common/text.module.css'
import { CardTip } from '../../guide/CardTip'
import { clueFacts, verdict } from '../../logic/approach'
import { money } from '../../../net/money'
import { Figures } from '../Figures'
import { Rows } from '../Rows'
import type { FormProps } from '.'

/** A stranger with an offer, and what it was once it has been answered. Nothing on it says which of its facts to go by. */
export function StrangerForm({ card, state, me, act, busy }: FormProps) {
  const { approach, cost = 0 } = card
  const { theirs, watching, moves, tale } = readingOf(card, state, me)
  const check = useCashCheck({ price: moves.accept ? cost : 0, me })
  if (!approach) return null
  const { reveal } = approach
  const done = moves.finish && <Button cue="ui-cancel" disabled={busy} onClick={() => act({ type: 'done' })}>{moves.finish}</Button>
  return (
    <Told
      form={reveal && !theirs ? 'report' : 'offer'}
      card={card}
      theirs={theirs}
      tale={tale}
      facts={!reveal && (theirs ? <Rows rows={[{ label: 'To pay now', value: money(cost) }, ...clueFacts(approach).map(({ label, value }) => ({ label, value }))]} /> : <Rows rows={strangerRows(approach)} />)}
      figures={!reveal && !theirs && <Figures first={{ value: money(cost), what: 'to pay now' }} second={{ value: money(approach.pays), what: 'they say you get back' }} />}
      rule={moves.accept && !approach.check && approach.fee <= me.cash && <p>Not sure? Somebody can look the firm up. They are right about nine times in ten.</p>}
      news={reveal?.kind ?? approach.check?.title}
      answers={moves.finish && (moves.accept ? <ApproachChoice card={card} approach={approach} state={state} me={me} act={act} busy={busy}>{done}</ApproachChoice> : <Done label={moves.finish} act={act} busy={busy} />)}
    >
      {isSunk(state) && <HardshipNote state={state} myId={me.id} />}
      {reveal && !watching && <p className={text.note}>{verdict(card)}</p>}
      {(reveal || approach.check) && <ApproachFacts card={card} approach={approach} watching={watching} found />}
      {check}
      <div className={styles.tip} data-on="dusk"><CardTip card={card} state={state} me={me} moves={moves} /></div>
      <Besides card={card} state={state} me={me} watching={watching} />
    </Told>
  )
}
