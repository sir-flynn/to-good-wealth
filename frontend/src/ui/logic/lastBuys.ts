import type { GameState, Holding, Player } from '../../net/protocol'
import { isLastRound } from './closing'
import { improveName } from './owning'
import { pointsForPay } from './race'
import { scoreOf } from './standings'

/** Something that cash can still pay for on a last turn. */
export interface LastBuy { id: string; name: string; how: string; cost: number; adds: number; /** That it brings by itself, which is often nothing. */ points: number }

export interface LastBuys {
  buys: LastBuy[]
  /** The best that all the cash can do, if that is anything: what to do, for how much and what it brings. */
  best: { names: string[]; cost: number; points: number } | null
}

const WEIGHED = 12 // things at most to weigh up together: every one more doubles the sums, and few people own as many

const cheapest = ({ ways = [] }: Holding) => ways.reduce<{ cost: number; adds: number } | null>((least, way) => (!least || way.cost < least.cost ? way : least), null)

/**
 * What somebody can still do with their cash on their last turn, and the points it brings. A step up the ladder may take several things that
 * bring nothing one by one, so the best of them together is worked out too: the most points and, of those, the least money.
 */
export function lastBuys(state: GameState, me: Player): LastBuys | null {
  const { race, phase, turnId } = state
  const score = scoreOf(state, me.id)
  if (!race || !score || !isLastRound(state) || phase !== 'roll' || turnId !== me.id || me.ring !== 'outer') return null
  const pays = (score.pays ?? 0) + (score.coming ?? 0)
  const has = pointsForPay(race, pays)
  const brings = (adds: number) => pointsForPay(race, pays + adds) - has
  const buys = me.holdings
    .flatMap((holding): LastBuy[] => {
      const way = cheapest(holding)
      return way && way.adds > 0 && way.cost <= me.cash ? [{ id: holding.id, name: holding.name, how: improveName(holding), ...way, points: brings(way.adds) }] : []
    })
    .sort((a, b) => b.points - a.points || b.adds / b.cost - a.adds / a.cost)
  return { buys, best: bestOf(buys.slice(0, WEIGHED), me.cash, brings) }
}

function bestOf(buys: LastBuy[], cash: number, brings: (adds: number) => number): LastBuys['best'] {
  let best: LastBuys['best'] = null
  for (let set = 1; set < 1 << buys.length; set++) {
    const chosen = buys.filter((_, i) => set & (1 << i))
    const cost = chosen.reduce((sum, buy) => sum + buy.cost, 0)
    if (cost > cash) continue
    const points = brings(chosen.reduce((sum, { adds }) => sum + adds, 0))
    if (points > (best?.points ?? 0) || (best && points === best.points && cost < best.cost)) best = { names: chosen.map(({ name }) => name), cost, points }
  }
  return best
}
