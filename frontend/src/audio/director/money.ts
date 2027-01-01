import type { GameState, Holding, Player } from '../../net/protocol'
import { TIMES } from '../../ui/table/times'
import { find, type Change, type Cue } from './cue'
import { ring, type Travel } from './travel'

const BIG = { inner: 5_000, outer: 100_000 }
const STRONG_YEARLY_RETURN = 1.05 // a year's cashflow against the money put down

/** Only the listener's own money is heard. The most specific sound wins; plain money in or out is the fallback. */
export function moneyCues(change: Change, travel: Travel | null, at: number): Cue[] {
  const before = find(change.before, change.myId)
  const after = find(change.after, change.myId)
  if (!before || !after) return []
  if (before.ring !== after.ring) return after.ring === 'outer' ? [{ id: 'money-in-big', at: at + 1500 }] : []
  if (isFreshStart(before, after, change.after)) return [{ id: 'fresh-start', at: at + 400 }, { id: 'sting-fresh-start', at: at + 800 }]
  const cues = [
    ...paydayCues(after, change.after, travel),
    ...loanCues(before, after, at),
    ...holdingCues(before, after, change, at),
    ...ventureCues(change, before, after, at),
  ]
  const delta = after.cash - before.cash
  const giving = change.after.card?.kind === 'giving'
  const dealt = change.after.card && change.after.card.id !== change.before.card?.id
  const seen = at + (change.calm ? 0 : TIMES.slip + (dealt ? TIMES.dealt : 0)) // as its slip stops and the figure changes
  if (!cues.length && delta && !giving) cues.push(plain(delta, after, seen))
  return cues
}

const plain = (delta: number, player: Player, at: number): Cue =>
  delta < 0 ? { id: 'money-out', at } : { id: delta >= BIG[player.ring] ? 'money-in-big' : 'money-in-small', at }

export function isFreshStart(before: Player, after: Player, state: GameState): boolean {
  if (after.skipTurns <= before.skipTurns) return false
  const soldUp = before.holdings.length > 0 && after.holdings.length === 0
  return soldUp || state.card?.kind !== 'redundancy'
}

function paydayCues(me: Player, state: GameState, travel: Travel | null): Cue[] {
  if (!travel || travel.roll.playerId !== me.id) return []
  const spaces = ring(state, travel.roll)
  const earning = travel.roll.ring === 'outer' || me.finances.cashflow >= 0
  return travel.steps.flatMap(({ space, at }) =>
    spaces[space].kind === 'payday' ? [{ id: earning ? 'payday' : 'money-out', at }] : [])
}

function loanCues(before: Player, after: Player, at: number): Cue[] {
  const owed = (player: Player, id: string) => player.loans.find((loan) => loan.id === id)?.balance ?? 0
  const ids = [...new Set([...before.loans, ...after.loans].map((loan) => loan.id))]
  const cues: Cue[] = []
  if (ids.some((id) => owed(after, id) > owed(before, id))) cues.push({ id: 'loan-borrow', at: at + 300 })
  if (ids.some((id) => owed(after, id) < owed(before, id))) cues.push({ id: 'loan-repay', at })
  return cues
}

/** Something the listener owned has gone and brought them nothing: a company that went bust, or a business that closed. */
function isLost(kind: Holding['kind'], { before, after, myId }: Change): boolean {
  if (kind === 'business') return after.card?.effect === 'close' && after.card.id !== before.card?.id
  const known = new Set(before.endings?.map(({ id }) => id))
  return kind === 'shares' && (after.endings ?? []).some(({ id, kind: how, stakes }) =>
    how === 'bust' && !known.has(id) && stakes.some(({ playerId, kept }) => playerId === myId && kept > 0))
}

function holdingCues(before: Player, after: Player, change: Change, at: number): Cue[] {
  const count = (player: Player, kind: Holding['kind']) =>
    player.holdings.reduce((sum, holding) => (holding.kind === kind ? sum + holding.qty : sum), 0)
  const cues: Cue[] = []
  for (const kind of ['property', 'business', 'shares'] as const) {
    const delta = count(after, kind) - count(before, kind)
    if (delta > 0) cues.push({ id: `buy-${kind}`, at })
    if (delta < 0 && isLost(kind, change)) cues.push({ id: 'money-out', at })
    else if (delta < 0) {
      cues.push({ id: kind === 'shares' ? 'sell-shares' : 'sell-asset', at }, plain(Math.abs(after.cash - before.cash), after, at + 500))
    }
    if (delta > 0 && kind !== 'shares' && isStrongDeal(change.after)) cues.push({ id: 'sting-deal', at: at + 500 })
  }
  return cues
}

function isStrongDeal({ card }: GameState): boolean {
  return !!card?.cashflow && card.cashflow * 12 >= (card.cost ?? 0) * STRONG_YEARLY_RETURN
}

function ventureCues({ before, after, myId }: Change, me: Player, meNow: Player, at: number): Cue[] {
  const owned = (state: GameState) => state.outer.filter((space) => space.ownerId === myId).length
  if (owned(after) > owned(before)) return [{ id: 'venture-buy', at }]
  const guest = after.card?.kind === 'venture' && after.card.ownerId === myId && after.turnId !== myId
  return guest && meNow.cash > me.cash ? [{ id: 'venture-rent', at: at + 300 }] : []
}
