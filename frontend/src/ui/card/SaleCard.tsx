import { useId } from 'react'
import { money } from '../../net/money'
import type { Card, GameAction, GameState, Holding, Player } from '../../net/protocol'
import { Button } from '../common/Button'
import type { Fact } from '../common/FactList'
import text from '../common/text.module.css'
import { useUnfold } from '../common/useUnfold'
import { manyOf } from '../logic/assetClass'
import { cardMoves } from '../logic/cardMoves'
import { lendersOpen } from '../logic/loans'
import { offerValue, wantsTied } from '../logic/offers'
import { TIED } from '../logic/owning'
import { Emblem } from '../table/emblems/Emblem'
import { emblemOf } from '../table/emblems/names'
import { Figures } from '../table/Figures'
import { PaperCard } from '../table/PaperCard'
import { Rows } from '../table/Rows'
import { usePlaces } from '../table/usePlaces'
import { SaleNote } from '../tax/SaleNote'
import type { ActionSender } from '../turn/useAction'
import { FittedCard } from './FittedCard'
import { HardshipNote } from './HardshipNote'
import styles from './Sale.module.css'
import { SaleItem } from './SaleItem'
import { WhoseDream } from './WhoseDream'

interface Props extends ActionSender { card: Card; state: GameState; me: Player }

/** Somebody who would buy what this player owns: what they offer, what is owed on it, and what is left. The bank may lend against it instead. */
export function SaleCard({ card, state, me, act, busy }: Props) {
  const { open, toggle, whenSettled, goTo } = useUnfold<string>()
  const ids = useId()
  const { form } = usePlaces().places
  const { sells, finish } = cardMoves(card, state, me)
  const mine = state.turnId === me.id
  const broke = Boolean(state.lastRoll?.freshStart) && state.lastRoll?.playerId === state.turnId // which matters more than the card
  const [only, ...others] = sells
  const single = others.length === 0
  const remortgages = lendersOpen(state, me) ? me.remortgages ?? [] : []
  const settledAct = (action: GameAction) => whenSettled(() => act(action))
  const nameId = ({ id }: Holding) => `${ids}-${id}`
  const answersTo = (holding: Holding) => (
    <>
      <Button cue="ui-confirm" aria-describedby={nameId(holding)} disabled={busy} onClick={() => settledAct({ type: 'sell', holdingId: holding.id })}>
        Sell for {money(offerValue(card, holding))}
      </Button>
      {remortgages.some(({ id, quotes }) => id === holding.id && quotes.length > 0) && (
        <Button aria-expanded={open === holding.id} aria-describedby={nameId(holding)} disabled={busy} onClick={() => toggle(holding.id)}>
          {open === holding.id ? 'Close offer' : single ? 'Keep it and borrow' : 'Borrow'}
        </Button>
      )}
    </>
  )
  const player = state.players.find(({ id }) => id === state.turnId)
  const words = (
    <>
      <HardshipNote state={state} myId={me.id} />
      <p>{card.body}</p>
      {card.mult && !(broke && !only) ? <p>They pay {card.mult}% of what it is worth. Wants: {manyOf(card.class ?? '')}</p> : null}
      {!only && mine && <p className={styles.nothing}>{wantsTied(card, me) ? TIED : 'You own nothing this buyer wants.'}</p>}
      {card.help && <p className={text.note}>{card.help}</p>}
      <WhoseDream card={card} state={state} me={me} />
      {only && (
        <ul className={`${styles.list} ${single ? styles.single : ''}`} aria-label="What you could sell">
          {sells.map((holding) => (
            <SaleItem
              key={holding.id} holding={holding} me={me} remortgage={remortgages.find(({ id }) => id === holding.id)} open={open === holding.id}
              brief={single} goTo={goTo} nameId={nameId(holding)} act={settledAct} busy={busy}
            >
              {!single && <div className={styles.choices}>{answersTo(holding)}</div>}
            </SaleItem>
          ))}
        </ul>
      )}
    </>
  )
  const whose = !mine && player && `${player.name}'s card`
  const done = finish && <Button primary={!only} cue={only ? 'ui-cancel' : 'ui-confirm'} disabled={busy} onClick={() => act({ type: 'done' })}>{finish}</Button>
  const look = { title: card.title, whose, words }
  if (!only || !single) {
    const Paper = finish ? FittedCard : PaperCard
    return <Paper form="offer" {...look} emblem={finish && form !== 'side' && <Emblem name={emblemOf(card)} square />} answers={done} />
  }
  return (
    <FittedCard
      form="deal" {...look} emblem={<Emblem name={emblemOf({ ...card, class: only.class })} />}
      figures={!open && <SaleFigures card={card} holding={only} me={me} />} // the bank's offer has its own
      answers={<div className={styles.choices}>{answersTo(only)}{done}</div>}
    />
  )
}

/** What arrives, and how it is reckoned. */
function SaleFigures({ card, holding, me }: { card: Card; holding: Holding; me: Player }) {
  const brings = offerValue(card, holding)
  const { mortgage } = holding
  const tax = card.sale?.tax ?? 0
  const offer = card.sale ? brings + tax + mortgage : Math.floor(((holding.worth || holding.price) * (card.mult ?? 100)) / 100)
  const rows: Fact[] = [
    { label: 'They offer', value: money(offer) },
    ...(mortgage > 0 ? [{ label: 'You owe on it', value: money(-mortgage) }] : []),
    ...(tax > 0 ? [{ label: 'Tax', value: money(-tax) }] : []),
  ]
  return (
    <div className={styles.figures}>
      <Figures first={{ value: money(brings), what: 'for you, in cash' }} second={holding.cashflow ? { value: `${holding.cashflow < 0 ? '+' : ''}${money(-holding.cashflow)}`, what: `every ${me.ring === 'outer' ? 'payday' : 'month'}` } : undefined} />
      {rows.length > 1 && <Rows rows={rows} />}
      {card.sale && <SaleNote sale={card.sale} abroad={me.taxes?.abroad} />}
    </div>
  )
}
