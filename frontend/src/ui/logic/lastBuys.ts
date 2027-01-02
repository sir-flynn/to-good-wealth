import { hasDream } from '../../net/hasDream'
import { priceNow } from '../../net/priceNow'
import type { GameState, Holding, Player, QuarterId, Race } from '../../net/protocol'
import { isLastRound } from './closing'
import { nextPart } from './landmarks'
import { LOAN_STEP, monthlyPayment } from './loans'
import { improveName } from './owning'
import { dreamGap, dreamOf, hasEscaped } from './progress'
import { countsMore, quarterName, wouldTake } from './quarters'
import { pointsForPay } from './race'
import { scoreOf } from './standings'

/** Something that cash can still pay for on a last turn. */
export interface LastBuy { id: string; name: string; how: string; cost: number; /** To each payday or, in The Grind, off what goes out each month. */ adds: number; /** That it brings by itself, which is often nothing. */ points: number; /** Of those, what is theirs whatever else they buy. */ flat?: number; /** Where it stands. */ quarter?: QuarterId; /** What it adds there, where that is less. */ there?: number; /** The quarter it would win by itself. */ wins?: string }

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
  if (!race || !score || !isLastRound(state) || phase !== 'roll' || turnId !== me.id) return null
  if (me.ring === 'inner') return toLeave(race, me)
  const pays = (score.pays ?? 0) + (score.coming ?? 0)
  const has = pointsForPay(race, pays)
  const quartersWon = (chosen: Chosen[]) => {
    const adds = new Map<QuarterId, number>()
    for (const { quarter, adds: more, there = more } of chosen) if (quarter) adds.set(quarter, (adds.get(quarter) ?? 0) + there)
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
      const there = countsMore(holding, way?.adds ?? 0)
      return way && way.adds > 0 && way.cost <= me.cash ? [{
        id: holding.id, name: holding.name, how: improveName(holding), cost: way.cost, adds: way.adds, points: brings([{ ...way, quarter: holding.quarter, there }]).points,
        quarter: holding.quarter, there, wins: wouldTake(state, me, holding.quarter, there) ? quarterName(state, holding.quarter) : undefined,
      }] : []
    })
  const buys = [...reserved(state, me, score.dreamWorth), ...parts, ...ways].sort((a, b) => b.points - a.points || b.adds / b.cost - a.adds / a.cost)
  return { buys, best: bestOf(buys.slice(0, WEIGHED), me.cash, brings) }
}

/** A dream that has been put aside for them, which is bought from wherever they are. Any other has to be landed on. */
function reserved(state: GameState, me: Player, points = 0): LastBuy[] {
  const dream = dreamOf(state, me)
  if (!dream || !me.reserved || points === 0 || hasDream(me)) return []
  const { cash, stamps } = dreamGap(me, dream)
  return cash > 0 || stamps > 0 ? [] : [{ id: 'dream', name: dream.name, how: 'Buy it', cost: Math.max(0, priceNow(dream) - me.reserved), adds: 0, points, flat: points }]
}

/**
 * In The Grind only leaving it brings points, and with no other turn to do it on, the final count lets out anybody whose things cover what
 * they spend. Paying off loans makes that less, so this is the cheapest way of paying off enough. Nothing for somebody who is as good as out.
 */
function toLeave({ worth }: Race, me: Player): LastBuys | null {
  if (hasEscaped(me)) return null
  const { passive, expenses } = me.finances
  const points = worth.freedom + (me.comebacks?.find(({ kind, back }) => kind === 'broke' && !back)?.points ?? 0)
  const bank = me.loans.find(({ id }) => id === 'bank')
  const whole = me.loans.filter(({ id }) => id !== 'bank')
  let found: LastBuys = { buys: [], best: null }
  for (let set = 0; set < 1 << whole.length; set++) {
    if (whole.some(({ id }, i) => id === 'dear' && !(set & (1 << i)))) continue // it has to be cleared before any other
    const buys = whole.filter((_, i) => set & (1 << i)).map(({ id, name, balance, payment }): LastBuy => ({ id, name, how: 'Pay it off', cost: balance, adds: payment, points: 0 }))
    const gap = expenses - passive + 1 - buys.reduce((sum, { adds }) => sum + adds, 0)
    if (gap > 0) {
      const some = bank && enough(me, bank, gap)
      if (!some) continue
      buys.push({ id: bank.id, name: bank.name, how: some.cost < bank.balance ? 'Pay off some of it' : 'Pay it off', ...some, points: 0 })
    }
    const cost = buys.reduce((sum, buy) => sum + buy.cost, 0)
    if (cost <= me.cash && (!found.best || cost < found.best.cost)) found = { buys: buys.map((buy) => ({ ...buy, points: buys.length === 1 ? points : 0 })), best: { names: buys.map(({ name }) => name), cost, points } }
  }
  return found
}

/** The least of the bank's loan to pay off for so much less a month, if all of it would do. */
function enough(me: Player, { balance, payment }: { balance: number; payment: number }, gap: number): { cost: number; adds: number } | null {
  for (let cost = LOAN_STEP; cost <= balance; cost += LOAN_STEP) {
    const adds = payment - monthlyPayment(me, balance - cost)
    if (adds >= gap) return { cost, adds }
  }
  return null
}

type Chosen = Pick<LastBuy, 'adds' | 'flat' | 'quarter' | 'there'>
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
