import type { ReactNode } from 'react'
import { money } from '../../net/money'
import type { GameState, Holding, Player } from '../../net/protocol'
import text from '../common/text.module.css'
import { quickSale } from '../logic/gains'
import { stakeLine } from '../logic/investing'
import { canManage, canSell, saleFacts, saleShut, worthToday } from '../logic/owning'
import { howMany, paidEach, paidWords, pays } from './pages'
import styles from './Page.module.css'
import { Trade } from './Trade'

export const SETS_PRICE = 'The latest card for a company sets its price'
/** When shares from cards can be sold, which differs between the two rings. */
export const whenSold = ({ ring }: Player) => (ring === 'inner' ? 'you can sell when another comes up, on anybody\'s turn.' : 'you can sell at the start of your own turn.')

/** Today's price, which the latest card for the company has set. */
export const cardPrice = (state: GameState, holding: Holding) => Math.round(worthToday(state, holding) / holding.qty)

interface Props { holding: Holding; state: GameState; me: Player; busy: boolean; onSell: (holding: Holding, qty: number, brings: number) => void }

export function CardFacts({ holding, state, me }: Pick<Props, 'holding' | 'state' | 'me'>) {
  const { cashflow } = holding
  return (
    <>
      <dl className={styles.facts}>
        <div><dt>Each payday</dt><dd>{cashflow > 0 ? money(cashflow) : cashflow < 0 ? `Costs ${money(-cashflow)}` : 'Pays nothing'}</dd></div>
        <div><dt>Reports</dt><dd>None</dd></div>
        <div><dt>You paid</dt><dd>{paidWords(paidEach(holding))}</dd></div>
      </dl>
      <p>{stakeLine(holding, cardPrice(state, holding))}</p>
      {me.ring === 'outer' && <p>Out here you can sell shares from cards, but not buy more.</p>}
    </>
  )
}

/** Why they cannot be sold at this moment, or null while they can. */
export function cardShut(state: GameState, me: Player, holding: Holding): string | null {
  if (me.ring === 'inner') return 'These sell when a card for the same company comes up, on anybody\'s turn.'
  if (saleShut(holding)) return saleShut(holding)
  if (canManage(state, me)) return canSell(holding) ? null : 'Nobody is buying these just now.'
  return state.turnId === me.id ? 'You have rolled. You can sell these at the start of your next turn.' : 'You can sell these on your own turn, before you roll.'
}

export function CardTrade({ holding, state, me, busy, onSell }: Props) {
  const shut = cardShut(state, me, holding)
  if (shut) return <p>{shut}</p>
  const { name, qty } = holding
  return (
    <Trade
      verb="Sell" name={name} price={cardPrice(state, holding)} max={qty} start={qty} busy={busy}
      onTrade={(count, brings) => onSell(holding, count, brings)}
      saleOf={(count) => quickSale(holding, count, me.taxes)}
      abroad={me.taxes?.abroad}
      about={(count) => saleFacts(state, me, holding, count).slice(1).map((fact) => <p key={fact}>{fact}</p>)} // the first is what they are worth, which stands above
    />
  )
}

/** One of them, on a page of its own. */
export const CardSharePage = ({ holding, state, me, busy, onSell, news }: Props & { news: ReactNode }) => (
  <article className={styles.page} aria-label={holding.name}>
    <div className={styles.told}>
      <header className={styles.header}><h2>{holding.name}</h2><p className={styles.price}>{money(cardPrice(state, holding))}</p></header>
      <CardFacts holding={holding} state={state} me={me} />
    </div>
    <section className={styles.foot} aria-label={`Sell ${holding.name}`}>
      <p>Cash <b>{money(me.cash)}</b></p>
      {news}
      <CardTrade holding={holding} state={state} me={me} busy={busy} onSell={onSell} />
    </section>
  </article>
)

/** All of them under each other, where there is no list beside the page. */
export const CardShares = ({ holdings, state, me, busy, onSell }: Omit<Props, 'holding'> & { holdings: Holding[] }) => (
  <>
    <p>{SETS_PRICE}, and {whenSold(me)}{me.ring === 'outer' && ' You cannot buy more of them out here.'}</p>
    <p>Cash <b>{money(me.cash)}</b></p>
    {holdings.map((holding) => (
      <section key={holding.id} className={styles.share} aria-label={holding.name}>
        <header className={styles.header}><h2>{holding.name}</h2><p className={styles.price}>{money(cardPrice(state, holding))}</p><p className={text.hidden}>a share</p></header>
        <p className={styles.headline}>{howMany(holding.qty)}, {pays(holding.cashflow)}</p>
        <p>{stakeLine(holding, cardPrice(state, holding))}</p>
        <CardTrade holding={holding} state={state} me={me} busy={busy} onSell={onSell} />
      </section>
    ))}
  </>
)
