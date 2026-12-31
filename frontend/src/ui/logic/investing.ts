import { money } from '../../net/money'
import type { Ending, GameState, Holding, Listing, Player, Report } from '../../net/protocol'
import type { Fact } from '../common/FactList'
import { aloneAtLast } from './closing'
import { maxShares } from './shares'
import { plural } from './words'

export const stakeIn = (me: Player, companyId: string): Holding | undefined =>
  me.holdings.find((h) => h.kind === 'shares' && h.class === companyId)

/** Shares change hands on anybody's turn, at nearly any moment: see marketShut in backend/internal/game/trading.go. */
export const marketOpen = (state: GameState, me: Player) => marketShut(state, me) === null

/** Most shares they may buy now. In The Good Life a stake may come to one payday's worth, as in backend/internal/game/investor.go. */
export function mostShares(me: Player, { id, price }: Listing): number {
  const most = maxShares(me.cash, price)
  return me.ring === 'inner' ? most : Math.min(most, Math.max(0, maxShares(me.outerIncome, price) - (stakeIn(me, id)?.qty ?? 0)))
}

/** Whether a stake is as big as it may be, whatever the cash. */
export const isFullStake = (me: Player, { id, price }: Listing) =>
  me.ring === 'outer' && maxShares(me.outerIncome, price) <= (stakeIn(me, id)?.qty ?? 0)

export const latest = (company: Listing): Report => company.reports[company.reports.length - 1]

const BOSSES = { [-1]: 'Selling their shares', 0: 'Holding their shares', 1: 'Buying more shares' }

/** The figures behind the headline, each with why an investor would look at it. */
export function figures({ sales, runway, bosses }: Report): Fact[] {
  return [
    { label: 'Sales', value: sales === 0 ? 'No change' : `${sales > 0 ? 'Up' : 'Down'} ${Math.abs(sales)}%`, explain: 'Are more people buying, or fewer? One poor report can be bad luck. Several in a row is a pattern.' },
    { label: 'Cash left', value: plural(runway, 'month'), explain: 'How long it can keep going before its money runs out. A company with a great story and no cash is still in trouble.' },
    { label: 'The bosses are', value: BOSSES[bosses], explain: 'They know the company best. Buying suggests they believe in it. Selling can mean trouble, or just a new kitchen.' },
  ]
}

/** How the latest report moved the price, to follow it in a sentence. Empty before there have been two. */
export function priceMove({ price, reports }: Listing): string {
  const before = reports.at(-2)?.price
  if (before === undefined) return ''
  return before === price ? ', the same as before' : `, ${price > before ? 'up' : 'down'} from ${money(before)}`
}

/** What a player's stake has gained or lost so far. */
export function stakeLine(stake: Holding, price: number): string {
  const change = price * stake.qty - (stake.paid ?? stake.price * stake.qty)
  const since = change === 0 ? 'the same as you paid' : `${money(Math.abs(change))} ${change > 0 ? 'more' : 'less'} than you paid`
  const cost = stake.paid ? `which cost you ${money(stake.paid)} in all` : `bought at ${money(stake.price)} each`
  return `You hold ${shares(stake.qty)}, ${cost}. They are worth ${money(price * stake.qty)}, ${since}.`
}

const shares = (qty: number) => `${qty.toLocaleString('en-GB')} ${qty === 1 ? 'share' : 'shares'}`

/** A trade that has been asked for, and what the player held when they asked. */
export interface Trade { verb: 'Buy' | 'Sell'; qty: number; price: number; held: number; /** What the Ministry has of a sale. */ tax?: number }

/** Confirms a trade. It goes by what the player holds now, not by what was pressed, since a press can be ignored or refused. */
export function tradeNews({ verb, qty, price, held, tax = 0 }: Trade, name: string, holds: number): string | null {
  const buying = verb === 'Buy'
  if (holds !== held + (buying ? qty : -qty)) return null
  return `You ${buying ? 'bought' : 'sold'} ${shares(qty)} in ${name} at ${money(price)}, for ${tax > 0 ? `${money(qty * price - tax)} after ${money(tax)} tax` : money(qty * price)}.`
}

/** Shares from a card, whose companies are not among those that publish reports. */
export const otherShares = ({ companies = [] }: GameState, me: Player) =>
  me.holdings.filter(({ kind, class: symbol }) => kind === 'shares' && !companies.some(({ id }) => id === symbol))

/** Introduces the stock market to somebody who has no shares in it, once they have found their feet and could buy one. */
export function marketHint(state: GameState, me: Player): string | null {
  const { companies = [], turnNo, players } = state
  if (turnNo <= players.length || !companies.some(({ price }) => price <= me.cash) || companies.some(({ id }) => stakeIn(me, id))) return null
  return 'There is a stock market here too. You can buy and sell shares in three companies, on your turn before you roll or while others play. See Stock market.'
}

/** Why this player cannot trade now, or null while they can. */
export function marketShut({ phase, turnId, waiting, players, closing, pause }: GameState, me: Player): string | null {
  if (pause?.on) return 'The game is paused, so the market is shut until it goes on.'
  if (turnId === me.id) return phase === 'roll' ? null : 'You have rolled, so the market is shut until your turn is over.'
  if (phase === 'card' && waiting.includes(me.id)) return 'The card on the table needs your answer first. Then the market is open to you.'
  const seat = (id: string) => players.findIndex((player) => player.id === id)
  const alone = aloneAtLast({ closing, players })
  if (closing && closing.left > 0 && ((alone && alone.id !== me.id) || (closing.left === 1 && seat(me.id) < seat(turnId)))) return 'You have had your last turn, so the market has shut for you.'
  return null
}

/** Changes whenever a company publishes a report, or another takes its place. */
export const reportsKey = ({ code, companies = [] }: Pick<GameState, 'code' | 'companies'>) =>
  [code, ...companies.map(({ id, reports }) => `${id}:${reports.length}`)].join()

/** Companies whose story has just ended while this player held their shares: what came of each, until they next roll. Missing turns must not cost them the news. */
export function endingNews({ endings = [] }: GameState, me: Player): string[] {
  return endings
    .filter(({ turn, stakes }) => turn >= (me.rolled ?? 0) && stakes.some(({ playerId, kept }) => playerId === me.id && kept > 0))
    .map((ending) => `${endingHeadline(ending)}. ${hindsight(ending, me.id)[0]}`)
}

export const endingHeadline = ({ name, kind, price }: Ending) =>
  kind === 'bust' ? `${name} went bust` : `${name} was bought for ${money(price)} a share`

/** What holding on or selling early meant for this player, now that everyone knows the ending. */
export function hindsight({ price, stakes }: Ending, myId: string): string[] {
  const mine = stakes.find(({ playerId }) => playerId === myId)
  if (!mine) return ['You had no shares in this one.']
  const lines: string[] = []
  if (mine.kept > 0) {
    const profit = price * mine.kept - mine.paid
    lines.push(price === 0
      ? `You held on and lost the ${money(mine.paid)} you put in.`
      : `You held on and received ${money(price * mine.kept)}, ${profit === 0 ? 'what you paid' : `${money(Math.abs(profit))} ${profit > 0 ? 'more' : 'less'} than you paid`}.`)
  }
  if (mine.sold > 0) {
    const { extra = 0 } = mine
    const missed = price * (mine.sold + extra) - mine.takings
    lines.push(missed > 0
      ? `You sold ${plural(mine.sold, 'share')} early for ${money(mine.takings)}. Waiting would have paid ${money(missed)} more${extra > 0 ? ', because shares from The Grind became more of them in The Good Life' : ''}.`
      : missed < 0
        ? `You sold ${plural(mine.sold, 'share')} in time for ${money(mine.takings)}. Waiting would have cost you ${money(-missed)}.`
        : `You sold ${plural(mine.sold, 'share')} for ${money(mine.takings)}, the same as waiting would have paid.`)
  }
  return lines
}
