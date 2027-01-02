import type { Card, GameState, Player } from '../../../net/protocol'
import { money } from '../../../net/money'
import { HardshipNote } from '../../card/HardshipNote'
import { WhoseDream } from '../../card/WhoseDream'
import { CoverNote } from '../../insurance/CoverNote'
import { SavedNote } from '../../craze/SavedNote'
import { Thanks } from '../../landmarks/Thanks'
import { cardMoves } from '../../logic/cardMoves'
import { stageName } from '../../logic/companyStage'
import { hardshipOf } from '../../logic/hardship'
import { takenCopy } from '../../logic/takenCopy'
import { periodOf } from '../../logic/words'
import { Answers } from '../Answers'
import { type EmblemName, emblemOf } from '../emblems/names'
import { Rows } from '../Rows'
import styles from './Bill.module.css'
import type { FormProps } from '../forms'
import { Receipt } from './Receipt'

const MOTORING = /tyre|\bMOT\b|parking|\bcar\b/i
const PLUMBING = /boiler|leak|washing machine/i

const pictureOf = (card: Card): EmblemName => (card.kind !== 'bill' ? emblemOf(card) : MOTORING.test(card.title) ? 'car' : PLUMBING.test(card.title) ? 'spanner' : 'bill')

/** The one sum of it, and what it is where a sum alone would not say. */
function sumOf({ cost = 0, gain = 0, cashflow = 0, effect }: Card, period: string): { value: string; what?: string } | null {
  if (cost > 0) return { value: money(cost) }
  if (gain > 0) return { value: `+${money(gain)}`, what: 'in your cash' }
  if (!cashflow) return null
  const less = effect === 'shrink' || effect === 'close'
  return { value: money(Math.abs(cashflow)), what: `${less ? 'less' : 'more to pay'} each ${period}` }
}

/** What it did to their cash, as long as nothing else has changed that since. */
function cashRows({ cost = 0, gain = 0, covered = 0 }: Card, { lastRoll, turnId }: GameState, { cash, cashMoves }: Player) {
  const change = gain - cost
  if (!change || cashMoves?.at(-1)?.change !== change) return [{ label: 'Cash', value: money(cash), strong: true }]
  const borrowed = lastRoll?.playerId === turnId ? lastRoll?.borrowed ?? 0 : 0
  return [
    { label: 'Cash', value: money(cash - change - covered - borrowed) },
    ...(covered > 0 ? [{ label: 'Insurance paid', value: `+${money(covered)}` }] : []),
    ...(borrowed > 0 ? [{ label: 'Borrowed', value: `+${money(borrowed)}` }] : []),
    { label: change > 0 ? 'With it' : 'Once it is paid', value: money(cash), strong: true },
  ]
}

/** Something that has to be paid, or that has just happened, with nothing to decide. The server has taken the sum by the time the card is there. */
export function Bill({ card, state, me, act, busy }: FormProps) {
  const { finish } = cardMoves(card, state, me)
  const sum = sumOf(card, periodOf(me))
  const rows = cashRows(card, state, me)
  const news = card.effect === 'close' ? takenCopy(card, me) : null
  return (
    <Receipt
      title={card.title} plain={Boolean(hardshipOf(state, me.id))} emblem={pictureOf(card)}
      words={
        <>
          <p>{card.body}</p>
          {news && <p>{news}</p>}
          <HardshipNote state={state} myId={me.id} />
          {rows.length === 1 && <CoverNote card={card} mine />} {/* else it stands among the sums */}
          <SavedNote card={card} legacy={state.legacy} />
          <Thanks card={card} state={state} />
          {card.help && <p>{card.help}</p>}
          <WhoseDream card={card} state={state} me={me} />
        </>
      }
      figures={
        <>
          {sum && <p className={styles.sum}><b>{sum.value}</b>{sum.what && <> <span>{sum.what}</span></>}</p>}
          <div className={styles.rows}><Rows rows={[
            ...(card.about ? [{ label: 'Business', value: card.about }] : []),
            ...(card.about && card.effect !== 'close' ? [{ label: 'Stage', value: stageName(card.stage) }] : []),
            ...rows,
          ]} /></div>
        </>
      }
      answers={finish && <Answers only busy={busy} answers={[{ label: 'Carry on', cue: 'ui-confirm', onPress: () => act({ type: 'done' }) }]} />}
    />
  )
}
