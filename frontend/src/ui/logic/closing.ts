import type { GameState, Player } from '../../net/protocol'
import { plural } from './words'

type Ending = Pick<GameState, 'closing'>

const MANY_PLAYERS = 5 // from here on, the last two in The Grind have two turns a round

export const isLastRound = ({ closing }: Ending): boolean => Boolean(closing) && closing!.left <= 1

/** Whether everybody now sees only their own points. */
export const isSealed = ({ closing }: Ending): boolean => Boolean(closing?.sealed)

/** How long there is to go, short enough for a line that is always in view. */
export function roundsLeft(state: Ending): string {
  if (!state.closing) return ''
  return isLastRound(state) ? 'Last round' : `${plural(state.closing.left, 'round')} left`
}

/** The rounds that have still to begin before the end. */
export const roundsToCome = ({ closing }: Ending): number => (closing ? Math.max(0, closing.left - 1) : Infinity)

/** The most turns this player can still have before the end, counting one under way. */
export function turnsLeft(state: GameState, me: Player): number {
  const { closing, players, turnId } = state
  if (!closing) return Infinity
  const at = (id: string) => players.findIndex((player) => player.id === id)
  const later = roundsToCome(state)
  if (turnId === me.id) return 1 + Math.max(0, later - me.skipTurns)
  return Math.max(0, later + (at(me.id) > at(turnId) ? 1 : 0) - me.skipTurns)
}

/** Turns this player has yet to roll for. A turn whose card is on the table has been rolled for already. */
export const rollsLeft = (state: GameState, me: Player): number => turnsLeft(state, me) - (state.turnId === me.id && state.phase !== 'roll' ? 1 : 0)

/** Whether this player has a turn still to come, in the last round. */
export function lastTurn(state: GameState, me: Player): string | null {
  if (!isLastRound(state)) return null
  if (state.turnId === me.id) return 'Last round. This is your last turn.'
  return turnsLeft(state, me) > 0 ? 'Last round. You have one more turn.' : 'Last round. You have had your last turn.'
}

/** What is different about this round of the last lap. */
export function stageNews(state: GameState, me: Player): string | null {
  const { closing, players } = state
  const last = lastTurn(state, me)
  if (last || !closing) return last
  if (closing.sealed) return 'The standings are sealed. From here on you see only your own points.'
  const shut = me.ring === 'inner' ? ' Nobody lends anything now.' : players.length > 1 ? ' It is too late to start a lawsuit.' : ''
  return `The last lap: everybody has one more turn after this round.${shut}`
}

const ORDINALS = ['1st', '2nd', '3rd', '4th', '5th', '6th']

/** "1st of 3", or nothing while the standings are sealed. */
export function placeOf({ scores = [], closing }: Pick<GameState, 'scores' | 'closing'>, id: string): string {
  if (closing?.sealed) return ''
  return `${ORDINALS[scores.findIndex(({ playerId }) => playerId === id)] ?? 'last'} of ${scores.length}`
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

export const COUNTDOWN = 'countdown' // among what has been seen

/** The last lap, if this player has yet to be told. */
export const clockJustStarted = ({ closing }: GameState, seen: string[]): boolean =>
  Boolean(closing?.why && closing.left >= (closing.total ?? 0) - 1) && !seen.includes(COUNTDOWN)
