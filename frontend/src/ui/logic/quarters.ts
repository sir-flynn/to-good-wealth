import type { GameState, Happening, Holding, Player, Quarter, QuarterId } from '../../net/protocol'
import { money } from '../../net/money'
import { inSentence } from './craze'
import { listOf } from './words'

type Ring = Pick<GameState, 'quarters'>
type Table = Pick<GameState, 'quarters' | 'players'>

/** One of the four, by its number. There are none in the lobby, nor while a table plays on after the end. */
export const quarterCalled = ({ quarters = [] }: Ring, id: QuarterId | undefined): Quarter | undefined => quarters.find((quarter) => quarter.id === id)

/** "the Harbour", as it stands in the middle of a sentence. */
export const quarterName = (state: Ring, id: QuarterId | undefined): string => inSentence(quarterCalled(state, id)?.name ?? '')

/** The quarter that a space of the outer ring lies in: it is in as many equal parts as there are quarters. */
export function quarterAt({ quarters = [], outer }: Pick<GameState, 'quarters' | 'outer'>, space: number): QuarterId | undefined {
  return quarters[Math.floor((space * quarters.length) / Math.max(1, outer.length))]?.id
}

type Counted = Pick<Holding, 'cashflow' | 'arrived' | 'works'>

/** What something would count for in its quarter if it paid this much. What it already paid in The Grind is left out, but only something that loses money takes away. The server counts the same way. */
const countsAt = ({ arrived = 0 }: Counted, pays: number) => pays - Math.min(arrived, Math.max(0, pays))

const toCome = ({ cashflow, works }: Counted) => cashflow + (works && !works.stopped ? works.adds ?? 0 : 0)

/** What something counts for in its quarter as it is, with work that has been paid for. */
export const countsThere = (holding: Counted): number => countsAt(holding, toCome(holding))

/** What paying so much more would add to that. */
export const countsMore = (holding: Counted, adds: number): number => countsAt(holding, toCome(holding) + adds) - countsThere(holding)

/** What somebody's things there count for each payday. The server lists only what is above nought, so things that lose more than they bring are added up here. */
export function paysThere(state: Ring, { id, holdings }: Pick<Player, 'id' | 'holdings'>, quarter: QuarterId): number {
  const counted = quarterCalled(state, quarter)?.strengths.find(({ playerId }) => playerId === id)
  if (counted) return counted.pays
  return Math.min(0, holdings.filter((holding) => holding.quarter === quarter).reduce((sum, holding) => sum + countsThere(holding), 0))
}

const mostOfOthers = ({ strengths }: Quarter, id: string) => strengths.filter(({ playerId }) => playerId !== id).reduce((most, { pays }) => Math.max(most, pays), 0)

/** Whether a player who does not run a quarter would, if their things there paid this much more. Being level is not enough. */
export function wouldTake(state: Ring, player: Player, id: QuarterId | undefined, adds: number): boolean {
  const quarter = quarterCalled(state, id)
  if (!quarter || quarter.runnerId === player.id || adds <= 0) return false
  return paysThere(state, player, quarter.id) + adds > mostOfOthers(quarter, player.id)
}

/** The quarter that somebody who runs it would lose by parting with one of their things, or nothing. Being level is enough to keep it, as long as anything there pays. */
export function losesWords(state: Ring, player: Player, holding: Holding): string | null {
  const quarter = quarterCalled(state, holding.quarter)
  if (!quarter || quarter.runnerId !== player.id) return null
  const left = paysThere(state, player, quarter.id) - countsThere(holding)
  return left <= 0 || left < mostOfOthers(quarter, player.id) ? `You would no longer run ${quarterName(state, quarter.id)}.` : null
}

/** The quarter that something would win for them, in words of its own, or nothing. */
export const givesWords = (state: Ring, player: Player, id: QuarterId | undefined, adds: number): string | null =>
  wouldTake(state, player, id, adds) ? `This would give you ${quarterName(state, id)}.` : null

const nameOf = ({ players }: Table, id: string | undefined) => players.find((player) => player.id === id)?.name ?? 'Somebody'

/** Who runs a quarter and what their things there pay. */
export function runnerWords(state: Table, { runnerId, strengths }: Quarter, myId: string): string {
  const [first, second] = strengths
  if (runnerId) return `${runnerId === myId ? 'You run' : `${nameOf(state, runnerId)} runs`} it, ${money(strengths.find(({ playerId }) => playerId === runnerId)?.pays ?? 0)} a payday.`
  if (!first || !second) return 'Nobody runs it.'
  const level = strengths.filter(({ pays }) => pays === first.pays).map(({ playerId }) => (playerId === myId ? 'you' : nameOf(state, playerId)))
  return `Nobody runs it: ${listOf(level)} are level on ${money(first.pays)}.`
}

/** How somebody else at the table stands beside whoever runs it: this player or, where that is them, whoever comes next. */
export function besideWords(state: Table, { id, runnerId, strengths }: Quarter, me: Pick<Player, 'id' | 'holdings'>): string {
  if (runnerId === me.id) {
    const next = strengths.find(({ playerId }) => playerId !== me.id)
    return next ? `Next is ${nameOf(state, next.playerId)}, ${money(next.pays)}.` : 'Nobody else has anything there that pays.'
  }
  const mine = strengths.find(({ playerId }) => playerId === me.id)
  if (!mine) return me.holdings.some(({ quarter, cashflow }) => quarter === id && cashflow > 0) ? 'What you have there does not count for anything yet.' : 'You have nothing there that pays.'
  return runnerId ? `You: ${money(mine.pays)}.` : ''
}

/** What standing something new in a quarter would do for its owner, before they choose. */
export function standsWords(state: Table, me: Player, id: QuarterId, adds: number, worth: number): string {
  const quarter = quarterCalled(state, id)
  if (!quarter) return ''
  if (quarter.runnerId === me.id) return 'You run it already.'
  if (wouldTake(state, me, id, adds)) return `It would be yours, worth ${worth} at the end.`
  const short = mostOfOthers(quarter, me.id) - paysThere(state, me, id) - adds
  if (!quarter.runnerId) return 'Nobody would run it yet.'
  return short > 0 ? `${nameOf(state, quarter.runnerId)} would still run it, by ${money(short)}.` : `${nameOf(state, quarter.runnerId)} would still run it, since level is not enough.`
}

/** The last word on each quarter among what the board has been told, for those that somebody has taken from this player. */
export function takenFrom({ happenings = [], ...state }: Pick<GameState, 'happenings' | 'quarters'>, myId: string): Happening[] {
  const latest = new Map<string, Happening>()
  for (const happening of happenings) if (happening.kind === 'quarter-taken' && happening.ref) latest.set(happening.ref, happening)
  return [...latest.values()].filter(({ otherId, playerId, ref }) => otherId === myId && playerId !== myId && quarterCalled(state, Number(ref) as QuarterId)?.runnerId === playerId)
}

/** "Ada runs the Harbour now, by £30,000 a payday." */
export function takenWords(state: Table, { playerId, ref }: Happening, me: Player): string {
  const quarter = quarterCalled(state, Number(ref) as QuarterId)
  if (!quarter) return ''
  const ahead = (quarter.strengths.find((strength) => strength.playerId === playerId)?.pays ?? 0) - Math.max(0, paysThere(state, me, quarter.id))
  return `${nameOf(state, playerId)} has taken ${inSentence(quarter.name)} from you${ahead > 0 ? `, by ${money(ahead)} a payday` : ''}.`
}
