import type { Player } from '../../../net/protocol'
import { money } from '../../../net/money'
import { CardStage } from '../../card/CardStage'
import { HardshipNote } from '../../card/HardshipNote'
import { incomeLines, type SheetLine, spendingLines } from '../../logic/balanceSheet'
import { cardMoves } from '../../logic/cardMoves'
import { signedMoney } from '../../logic/signedMoney'
import { Answers } from '../Answers'
import type { FormProps } from '.'
import styles from './payday.module.css'
import { Receipt } from './Receipt'

const MOST_NAMED = 3 // things that pay, each by its own name

const total = (lines: SheetLine[]) => lines.reduce((sum, { value }) => sum + value, 0)

/** What pays them, by name as long as that is a short list. */
function comesIn(me: Player): SheetLine[] {
  const lines = incomeLines(me)
  const paying = me.holdings.filter(({ cashflow }) => cashflow !== 0)
  if (me.ring === 'outer' || paying.length === 0 || paying.length > MOST_NAMED || paying.some(({ cashflow }) => cashflow < 0) || paying.reduce((sum, { cashflow }) => sum + cashflow, 0) !== me.finances.passive) return lines.filter(({ value }) => value !== 0)
  return lines.flatMap((line) => (line.id === 'passive' ? paying.map(({ id, name, cashflow }) => ({ id, label: name, value: cashflow })) : line.id === 'salary' ? [{ ...line, label: 'Salary' }] : [line]))
}

/** Both sides of a payday. Something may have changed since it was paid, or have taken a part of it, so the rest gets a line of its own and the sum is always right. */
export function paySlip(me: Player, stays: number): { into: SheetLine[]; out: SheetLine[] } {
  const into = comesIn(me)
  const out = [...spendingLines(me), ...(me.finances.pension ? [{ id: 'pension', label: 'Into your pension', value: me.finances.pension }] : [])].filter(({ value }) => value !== 0)
  const rest = stays - total(into) + total(out)
  if (rest > 0) into.push({ id: 'else', label: 'Everything else', value: rest })
  if (rest < 0) out.push({ id: 'else', label: 'Everything else', value: -rest })
  return { into, out }
}

const Side = ({ title, lines }: { title: string; lines: SheetLine[] }) => (
  <dl className={styles.side}>
    <div className={styles.whole}><dt>{title}</dt><dd>{money(total(lines))}</dd></div>
    {lines.map(({ id, label, value }) => <div key={id}><dt>{label}</dt><dd>{money(value)}</dd></div>)}
  </dl>
)

/** A pay slip: what came in, what went out again, and what stayed. */
export function PaydayForm(props: FormProps) {
  const { card, state, me, act, busy } = props
  if (state.turnId !== me.id) return <CardStage {...props} />
  const stays = card.cashflow ?? 0
  const { into, out } = paySlip(me, stays)
  const { finish } = cardMoves(card, state, me)
  return (
    <Receipt
      wide title={card.title} lead={card.body} emblem="coins"
      words={
        <>
          <HardshipNote state={state} myId={me.id} />
          <div className={styles.sides}>
            <Side title="Comes in" lines={into} />
            {out.length > 0 && <Side title="Goes out" lines={out} />}
          </div>
        </>
      }
      figures={<p className={styles.stays}><span>{stays < 0 ? 'Short by' : 'Stays with you'}</span> <b>{stays < 0 ? money(-stays) : signedMoney(stays)}</b></p>}
      answers={finish && <Answers only busy={busy} answers={[{ label: 'Carry on', cue: 'ui-confirm', onPress: () => act({ type: 'done' }) }]} />}
    />
  )
}
