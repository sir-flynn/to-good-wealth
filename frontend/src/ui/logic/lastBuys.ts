import type { GameState, Holding, Player, QuarterId } from '../../net/protocol'
import { isLastRound } from './closing'
import { nextPart } from './landmarks'
import { improveName } from './owning'
import { quarterName, wouldTake } from './quarters'
import { pointsForPay } from './race'
import { scoreOf } from './standings'

/** Something that cash can still pay for on a last turn. */
export interface LastBuy { id: string; name: string; how: string; cost: number; adds: number; /** That it brings by itself, which is often nothing. */ points: number; /** Of those, what is theirs whatever else they buy. */ flat?: number; /** Where it stands. */ quarter?: QuarterId; /** The quarter it would win by itself. */ wins?: string }

export interface LastBuys {
  buys: LastBuy[]
  /** The best that all the cash can do, if that is anything: what to do, for how much and what it brings. */
  best: { names: string[]; cost: number; points: number; /** Of those, for quarters, which somebody's last money may still take. */ inQuarters?: number } | null
}

const WEIGHED = 12 // things at most to weigh up together: every one more doubles the sums, and few people own as many

const cheapest = ({ ways = [] }: Holding) => ways.reduce<{ cost: number; adds: number } | null>((least, way) => (!least || way.cost < least.cost ? way : least), null)

/**
 * What somebody can still do with their cash on their last turn, and the points it brings. A step up the ladder may take several things that
 * bring nothing one by one, and so may a quarter, so the best of them together is worked out too: the most points and, of those, the least money.
 */
export function lastBuys(state: GameState, me: Player): LastBuys | null {
  const { race, phase, turnId } = state
  const score = scoreOf(state, me.id)
  if (!race || !score || !isLastRound(state) || phase !== 'roll' || turnId !== me.id || me.ring !== 'outer') return null
  const pays = (score.pays ?? 0) + (score.coming ?? 0)
  const has = pointsForPay(race, pays)
  const quartersWon = (chosen: Chosen[]) => {
    const adds = new Map<QuarterId, number>()
    for (const { quarter, adds: more } of chosen) if (quarter) adds.set(quarter, (adds.get(quarter) ?? 0) + more)
    return [...adds].filter(([quarter, more]) => wouldTake(state, me, quarter, more)).length
  }
  const brings = (chosen: Chosen[]): Brought => {
    const inQuarters = quartersWon(chosen) * race.worth.quarter
    const steps = pointsForPay(race, pays + chosen.reduce((sum, { adds }) => sum + adds, 0)) - has
    return { points: steps + inQuarters + chosen.reduce((sum, { flat = 0 }) => sum + flat, 0), inQuarters }
  }
  const part = nextPart(state, me)
  const parts: LastBuy[] = part && part.cost <= me.cash ? [{ id: 'part', name: part.landmark.name, how: 'Pay for a part', cost: part.cost, adds: 0, points: race.worth.part, flat: race.worth.part }] : []
  const ways = me.holdings
    .flatMap((holding): LastBuy[] => {
      const way = cheapest(holding)
      return way && way.adds > 0 && way.cost <= me.cash ? [{
        id: holding.id, name: holding.name, how: improveName(holding), cost: way.cost, adds: way.adds, points: brings([{ ...way, quarter: holding.quarter }]).points,
        quarter: holding.quarter, wins: wouldTake(state, me, holding.quarter, way.adds) ? quarterName(state, holding.quarter) : undefined,
      }] : []
    })
  const buys = [...parts, ...ways].sort((a, b) => b.points - a.points || b.adds / b.cost - a.adds / a.cost)
  return { buys, best: bestOf(buys.slice(0, WEIGHED), me.cash, brings) }
}

type Chosen = Pick<LastBuy, 'adds' | 'flat' | 'quarter'>
interface Brought { points: number; inQuarters: number }

function bestOf(buys: LastBuy[], cash: number, brings: (chosen: LastBuy[]) => Brought): LastBuys['best'] {
  let best: LastBuys['best'] = null
  for (let set = 1; set < 1 << buys.length; set++) {
    const chosen = buys.filter((_, i) => set & (1 << i))
    const cost = chosen.reduce((sum, buy) => sum + buy.cost, 0)
    if (cost > cash) continue
    const { points, inQuarters } = brings(chosen)
    if (points > (best?.points ?? 0) || (best && points === best.points && cost < best.cost)) best = { names: chosen.map(({ name }) => name), cost, points, inQuarters: inQuarters || undefined }
  }
  return best
}
