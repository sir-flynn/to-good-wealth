import { type ReactNode, useState } from 'react'
import { money } from '../../net/money'
import { Purchase } from '../afford/Purchase'
import { useCashCheck } from '../afford/useCashCheck'
import { Button } from '../common/Button'
import text from '../common/text.module.css'
import { CardTip } from '../guide/CardTip'
import { Thanks } from '../landmarks/Thanks'
import { offerCopy } from '../logic/cardCopy'
import { cashNeeded, isPersonal } from '../logic/cardMoney'
import { cardMoves } from '../logic/cardMoves'
import { takenCopy } from '../logic/takenCopy'
import { Answers } from '../table/Answers'
import type { FormProps } from '../table/forms'
import { PaperCard, type PaperForm } from '../table/PaperCard'
import { DaysNote } from '../tax/DaysNote'
import { HardshipNote } from './HardshipNote'
import { MonthlyLine } from './MonthlyLine'
import { useTight } from './useTight'
import { WhoseDream } from './WhoseDream'
import { Whose } from './Whose'
import styles from './YesOrNo.module.css'

interface Props extends FormProps {
  form?: PaperForm
  emblem: ReactNode
  /** What it costs, and what goes with that. */
  figures: ReactNode
  /** What saying yes does, after the card's own words, while there is still a choice. */
  more?: ReactNode
  /** What came of it for somebody else. */
  theirs: (name: string) => string
  /** Where saying yes takes more than cash: all the answers, given the one that says no. */
  answers?: (no: ReactNode) => ReactNode
  /** What they lack is no matter here, so neither is a way to borrow it. */
  unmoved?: string
}

/** A card with a price, and a yes and a no that look alike: an evening out, a stay, a cause, a dream. Whoever looks on sees what it costs and what came of it. */
export function YesOrNo({ form, emblem, figures, more, theirs, answers, unmoved, card, state, me, act, busy }: Props) {
  const player = state.turnId === me.id ? null : state.players.find(({ id }) => id === state.turnId)
  const mine = !player
  const moves = cardMoves(card, state, me)
  const price = cashNeeded(card)
  const spared = unmoved && price > me.cash ? unmoved : null
  const [crowded] = useState(price > me.cash) // there is more to say then, and it keeps the form it came in
  const stay = card.kind === 'residency'
  const check = useCashCheck({ price: moves.accept && !spared && card.kind !== 'dream' ? price : 0, me, stay })
  const { least, narrow } = useTight()
  const short = price > me.cash // which the button says too
  const came = card.taken && (player ? theirs(player.name) : takenCopy(card, me, Boolean(state.encore)))
  const done = () => act({ type: 'done' })
  const no = <Button cue="ui-cancel" disabled={busy} onClick={done}>{moves.finish}</Button>

  return (
    <PaperCard
      form={form ?? (crowded ? 'offer' : 'deal')}
      title={card.title}
      whose={player && <Whose colour={player.colour}>{player.name}'s card</Whose>}
      emblem={!(narrow && (form ?? crowded)) && emblem}
      words={
        <div className={styles.told}>
          {player && price > 0 && <p className={styles.price}><b>{money(price)}</b> {card.taken ? 'paid' : 'to pay'}</p>}
          {came && <p className={text.note}>{came}</p>}
          <p>{player && isPersonal(card) ? `${player.name} was told: “${card.body}”` : card.body}</p>
          {mine && <div data-on="dusk" className={styles.tip}><CardTip card={card} state={state} me={me} moves={moves} /></div>}
          {mine && <Thanks card={card} state={state} />}
          <MonthlyLine card={card} watching={player?.name} />
          <HardshipNote state={state} myId={me.id} />
          {mine && <DaysNote card={card} abroad={me.taxes?.abroad} />}
          {moves.accept && more}
          <WhoseDream card={card} state={state} me={me} />
        </div>
      }
      figures={mine && <div className={styles.figures}>{figures}{!(least && short) && check}</div>}
      answers={moves.finish && (
        !moves.accept || spared ? <Answers only busy={busy} note={spared} answers={[{ label: spared ? moves.finish : 'Carry on', cue: 'ui-confirm', onPress: done }]} /> : (
          <div className={styles.answers}>
            {answers ? answers(no) : <Purchase even price={price} stay={stay} label={offerCopy(card, me, state).accept} onBuy={() => act({ type: 'buy' })} state={state} me={me} act={act} busy={busy}>{no}</Purchase>}
          </div>
        )
      )}
    />
  )
}
