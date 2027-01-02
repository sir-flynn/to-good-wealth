import type { GameState, LogEntry, Mine, OwnPart, Player, Seen, SharedState } from './protocol'

/** What nobody is sent of somebody else. It stands empty, so that whatever asks for it all the same finds nothing. */
const UNTOLD = { profession: '', salary: 0, tax: 0, living: 0, perChild: 0, loans: [] }

const somebodyElse = (seen: Seen): Player => ({
  ...UNTOLD, ...seen,
  finances: { income: 0, ...seen.finances },
  holdings: seen.holdings.map(({ works, ...thing }) => ({ price: 0, mortgage: 0, qty: 1, ...thing, ...(works && { works: { started: 0, left: 0, ...works } }) })),
  fame: seen.fame && { about: '', since: 0, past: [], ...seen.fame },
  standing: seen.standing && { lines: [], ...seen.standing },
  gifts: seen.gifts?.map((gift) => ({ note: '', ...gift })),
})

/** The log with this player's own words in place of what the others read there. A line that the others do not get has no number, and goes after the one it came after. */
function withOwn(log: LogEntry[], own: LogEntry[] = []): LogEntry[] {
  if (own.length === 0) return log
  const all = new Map([...log, ...own.map(({ part = 0, ...entry }) => ({ ...entry, seq: entry.seq + part / 1000 }))].map((entry) => [entry.seq, entry]))
  return [...all.values()].sort((a, b) => a.seq - b.seq)
}

/** The game as this page shows it: what everybody is sent, with the whole of this player, their own card and whatever else is theirs in place of what the others get of it. */
export function putTogether(shared: SharedState, own?: OwnPart): { state: GameState; mine: Mine | null } {
  const { player, card, roll, log, suits, ready, ...mine } = own ?? {}
  const { world } = shared
  return {
    state: {
      ...shared,
      players: shared.players.map((seen) => (seen.id === player?.id ? player : somebodyElse(seen))),
      card: card && card.id === shared.card?.id ? card : shared.card,
      lastRoll: roll && roll.seq === shared.lastRoll?.seq ? roll : shared.lastRoll,
      log: withOwn(shared.log, log),
      ...(suits && { suits: shared.suits?.map((suit) => suits.find(({ id }) => id === suit.id) ?? suit) }),
      ...(ready && world && { world: { ...world, lines: world.lines.map((line) => (line.playerId === player?.id ? { ...line, ready } : line)) } }),
    },
    mine: Object.keys(mine).length > 0 ? mine : null,
  }
}
