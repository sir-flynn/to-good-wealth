import { money } from '../../net/money'
import type { Ending, GameState, Holding, Listing, Player, Report } from '../../net/protocol'
import type { Fact } from '../common/FactList'
import { plural } from './words'

export const stakeIn = (me: Player, companyId: string): Holding | undefined =>
  me.holdings.find((h) => h.kind === 'shares' && h.class === companyId)

/** Shares change hands on a player's own turn, before they roll. */
export const marketOpen = (state: GameState, me: Player) =>
  me.ring === 'inner' && state.phase === 'roll' && state.turnId === me.id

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

/** What a player's stake has gained or lost so far. */
export function stakeLine(stake: Holding, price: number): string {
  const change = (price - stake.price) * stake.qty
  const since = change === 0 ? 'the same as you paid' : `${money(Math.abs(change))} ${change > 0 ? 'more' : 'less'} than you paid`
  return `You hold ${plural(stake.qty, 'share')} worth ${money(price * stake.qty)}, ${since}.`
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
    const missed = price * mine.sold - mine.takings
    lines.push(missed > 0
      ? `You sold ${plural(mine.sold, 'share')} early for ${money(mine.takings)}. Waiting would have paid ${money(missed)} more.`
      : missed < 0
        ? `You sold ${plural(mine.sold, 'share')} in time for ${money(mine.takings)}. Waiting would have cost you ${money(-missed)}.`
        : `You sold ${plural(mine.sold, 'share')} for ${money(mine.takings)}, the same as waiting would have paid.`)
  }
  return lines
}
