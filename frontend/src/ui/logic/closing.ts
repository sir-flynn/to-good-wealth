import type { GameState, Player, Score } from '../../net/protocol'
import { listOf, plural } from './words'

type Ending = Pick<GameState, 'closing' | 'players'>

const anyGrinding = ({ players }: Ending) => players.some(({ ring }) => ring === 'inner')

export function isLastRound(state: Ending): boolean {
  const { closing } = state
  return Boolean(closing) && (closing!.most <= 1 || (closing!.least <= 1 && !anyGrinding(state)))
}

/** How long there is to go, short enough for a line that is always in view. */
export function roundsLeft(state: Ending): string {
  const { closing } = state
  if (!closing) return ''
  if (isLastRound(state)) return 'Last round'
  const { least, most } = closing
  if (!anyGrinding(state) || least === most) return `${plural(least, 'round')} left`
  return least > 1 ? `${least} to ${most} rounds left` : `Up to ${most} rounds left`
}

/** Whether this player has a turn still to come, in the last round. */
export function lastTurn(state: GameState, me: Player): string | null {
  if (!isLastRound(state)) return null
  const at = (id: string) => state.players.findIndex((player) => player.id === id)
  const toGo = at(me.id) - at(state.turnId)
  if (toGo === 0) return 'This is your last turn.'
  return toGo > 0 && me.skipTurns === 0 ? 'Last round. You have one more turn.' : 'Last round. You have had your last turn.'
}

const ORDINALS = ['1st', '2nd', '3rd', '4th', '5th', '6th']

/** "1st of 3" */
export function placeOf({ scores = [] }: GameState, id: string): string {
  return `${ORDINALS[scores.findIndex(({ playerId }) => playerId === id)] ?? 'last'} of ${scores.length}`
}

/** The buyer who has just had their card taken and is still looking at it. */
export const onMyNewDream = ({ phase, card, turnId, waiting }: GameState, me: Player) =>
  phase === 'card' && card?.kind === 'dream' && Boolean(card.taken) && turnId === me.id && waiting.includes(me.id)

/** Somebody else who won their dream within the last round, if this player has yet to be told. */
export const dreamJustWon = ({ players, turnNo }: GameState, me: Player, seen: string[]): Player | undefined =>
  players.find(({ id, dreamTurn }) => id !== me.id && dreamTurn && turnNo - dreamTurn <= players.length && !seen.includes(id))

/** What settled it between two players on the same points, in the order the server looks at them. */
function decider(state: GameState, first: Score, next: Score): string {
  if (first.reputation !== next.reputation) return 'the better reputation'
  const turn = ({ playerId }: Score) => state.players.find(({ id }) => id === playerId)?.dreamTurn || Infinity
  return turn(first) < turn(next) ? 'the earlier dream' : 'the most cash'
}

/** Why the game went the way it did: the points, a tie, or somebody overtaking the first to their dream. */
export function whyWon(state: GameState, myId: string): string | null {
  const [first, next] = state.scores ?? []
  if (!first || !next) return null
  const nameOf = ({ playerId, name }: Score) => (playerId === myId ? 'you' : name)
  if (first.total === next.total) {
    const level = state.scores!.filter(({ total }) => total === first.total).map(nameOf)
    return `The most points wins. ${listOf(level).replace(/^you/, 'You')} were level, and ${decider(state, first, next)} settled it.`
  }
  const pioneer = state.players.filter(({ dreamTurn }) => dreamTurn).sort((a, b) => a.dreamTurn! - b.dreamTurn!)[0]
  const passed = pioneer && pioneer.id !== first.playerId ? `${pioneer.id === myId ? 'You were' : `${pioneer.name} was`} first to a dream, but the most points wins.` : 'The most points wins.'
  const mine = state.scores!.find(({ playerId }) => playerId === myId)
  const rest = mine && mine !== first ? `You came ${placeOf(state, myId)}, with ${mine.total}.` : `${next.name} came next, with ${next.total}.`
  return `${passed} ${rest}`
}
