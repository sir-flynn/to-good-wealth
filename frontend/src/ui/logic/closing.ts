import type { GameState, Player } from '../../net/protocol'
type Ending = Pick<GameState, 'closing'>

export const MANY_PLAYERS = 5 // from here on, the last two in The Grind have two turns a round

export const isLastRound = ({ closing }: Ending): boolean => Boolean(closing) && closing!.left <= 1

/** The rounds that have still to begin before the end. */
export const roundsToCome = ({ closing }: Ending): number => (closing ? Math.max(0, closing.left - 1) : Infinity)

/** With two players, whoever did not reach the flag has the last round alone, with two turns in it. */
export const aloneAtLast = ({ closing, players }: Pick<GameState, 'closing' | 'players'>): Player | undefined =>
  closing?.aloneId ? players.find(({ id }) => id === closing.aloneId) : undefined

/** The most turns this player can still have before the end, counting one under way. */
export function turnsLeft(state: GameState, me: Player): number {
  const { closing, players, turnId, race } = state
  if (!closing) return Infinity
  if (closing.left <= 0) return 0 // the last question may still be open, but nobody has another turn
  const at = (id: string) => players.findIndex((player) => player.id === id)
  const alone = aloneAtLast(state)
  const last = closing.left <= 1
  if (alone && last) {
    if (alone.id !== me.id || at(me.id) < at(turnId)) return 0
    return turnId === me.id && race?.second ? 1 : Math.max(turnId === me.id ? 1 : 0, 2 - me.skipTurns)
  }
  const later = roundsToCome(state) + (alone ? (alone.id === me.id ? 1 : -1) : 0)
  if (turnId === me.id) return 1 + Math.max(0, later - me.skipTurns)
  return Math.max(0, later + (at(me.id) > at(turnId) ? 1 : 0) - me.skipTurns)
}

/** Turns this player has yet to roll for. A turn whose card is on the table has been rolled for already. */
export const rollsLeft = (state: GameState, me: Player): number => turnsLeft(state, me) - (state.turnId === me.id && state.phase !== 'roll' ? 1 : 0)

/** Whether this player has a turn still to come, in the last round. */
export function lastTurn(state: GameState, me: Player): string | null {
  if (!isLastRound(state)) return null
  if (state.closing?.left === 0) return 'Everybody has had their last turn.'
  const alone = aloneAtLast(state)
  if (alone && alone.id !== me.id) return `Last round. ${alone.name} has it alone, as you reached the flag.`
  if (alone && turnsLeft(state, me) > 1) return 'Last round. You have it alone, with two turns.'
  if (state.turnId === me.id) return 'Last round. This is your last turn.'
  return turnsLeft(state, me) > 0 ? 'Last round. You have one more turn.' : 'Last round. You have had your last turn.'
}

/** What is different about this round of the last lap. */
export function stageNews(state: GameState, me: Player): string | null {
  const { closing, players } = state
  const last = lastTurn(state, me)
  if (last || !closing) return last
  const shut = me.ring === 'inner' ? ' Nobody lends anything now.' : players.length > 1 ? ' It is too late to start a lawsuit.' : ''
  return `The last lap. After this round ${lastRoundWords(state, me)}.${shut}`
}

/** Who has a turn in the last round, to follow "after this round". */
export function lastRoundWords(state: Pick<GameState, 'closing' | 'players'>, me: Player): string {
  const alone = aloneAtLast(state)
  if (!alone) return 'everybody has one more turn'
  const comes = state.closing!.left > 1 && alone.finances.cashflow + (alone.vat?.inTill ?? 0) > 0 // once that round is there it has been paid, or not
  const brings = `with two turns${comes ? ' and an extra payday' : ''}`
  return alone.id === me.id ? `you have the last one alone, ${brings}` : `${alone.name} has the last one alone, ${brings}`
}

const ORDINALS = ['1st', '2nd', '3rd', '4th', '5th', '6th']

/** "1st of 3" at the end, where something always settles a tie if anything can. */
export function placeOf({ scores = [] }: Pick<GameState, 'scores'>, id: string): string {
  return `${ORDINALS[scores.findIndex(({ playerId }) => playerId === id)] ?? 'last'} of ${scores.length}`
}

/** The place somebody has while the race is on, which they share with everybody who has as many points. */
export function placeNow({ scores = [] }: Pick<GameState, 'scores'>, id: string): { place: string; shared: boolean } {
  const mine = scores.find(({ playerId }) => playerId === id)?.total ?? -Infinity
  return {
    place: ORDINALS[scores.filter(({ total }) => total > mine).length] ?? 'last',
    shared: scores.filter(({ total }) => total === mine).length > 1,
  }
}

/** "2nd of 6", or "level 2nd of 6" with somebody else on as many points. */
export function standingNow(state: Pick<GameState, 'scores'>, id: string): string {
  const { place, shared } = placeNow(state, id)
  return `${shared ? 'level ' : ''}${place} of ${state.scores?.length ?? 0}`
}

/** The buyer who has just had their card taken and is still looking at it. */
export const onMyNewDream = ({ phase, card, turnId, waiting }: GameState, me: Player) =>
  phase === 'card' && card?.kind === 'dream' && Boolean(card.taken) && turnId === me.id && waiting.includes(me.id)

/** The same for a dream that was reserved, which is bought before a roll and without a card. */
export const boughtFromAfar = ({ phase, turnId, turnNo }: GameState, me: Player, seen: string[]) =>
  phase === 'roll' && turnId === me.id && me.dreamTurn === turnNo && !seen.includes(me.id)

/** The most turns there are in a round: one each, and a second for whoever is last in The Grind. */
export function turnsInRound({ players }: Pick<GameState, 'players'>): number {
  const inside = players.filter(({ ring }) => ring === 'inner').length
  return players.length + (inside > 0 && inside < players.length ? Math.min(inside, players.length < MANY_PLAYERS ? 1 : 2) : 0)
}

/** Whether something that happened on this turn is news to a player: they have not rolled for themselves on a later one. */
export const sinceTheirRoll = (state: Pick<GameState, 'players' | 'turnNo'>, { rolled }: Player, turn: number): boolean =>
  rolled ? turn >= rolled : state.turnNo - turn <= turnsInRound(state)

/** Somebody else who won their dream within the last round, if this player has yet to be told. Those from before the result are old news. */
export const dreamJustWon = ({ players, turnNo, encore, result }: GameState, me: Player, seen: string[]): Player | undefined =>
  players.find(({ id, dreamTurn }) => id !== me.id && dreamTurn && !(encore && result?.scores.some((score) => score.playerId === id && score.dreamTurn)) && turnNo - dreamTurn <= turnsInRound({ players }) && !seen.includes(id))

export const LAST_LAP = 'last-lap' // among what has been seen

/** The last lap, if this player has yet to be told. */
export const clockJustStarted = ({ closing }: GameState, seen: string[]): boolean =>
  Boolean(closing?.why && closing.left >= (closing.total ?? 0) - 1) && !seen.includes(LAST_LAP)
