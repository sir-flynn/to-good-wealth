import { shortMoney } from '../../net/money'
import type { GameState, Player, Relying } from '../../net/protocol'
import { rollsLeft } from './closing'

const SIZES = ['no trouble', 'small', 'large', 'very large']

export const sizeOf = (size: number) => SIZES[size] ?? SIZES[3]

export const capital = (words: string) => words.charAt(0).toUpperCase() + words.slice(1)

/** "Staff, large" */
export const named = ({ name, size }: Pick<Relying, 'name' | 'size'>) => `${name}, ${sizeOf(size)}`

/** What a line in the list says where its size goes, for somebody who can no longer be any trouble. */
export function standingOf({ size, settled }: Relying): string {
  if (settled) return 'Put right'
  return size === 0 ? 'Taken care of' : capital(sizeOf(size))
}

/** What made a group bigger or smaller, or what still would. */
export function changeOf({ left, eased, advice }: Relying): string | null {
  if (left) return 'You left their letter, so they come first, and they count for more.'
  if (eased) return `A size smaller, because ${eased}.`
  return advice ?? null
}

/** Everybody who could still bring somebody a problem. */
export const troubling = ({ relying = [] }: Player) => relying.filter(({ size }) => size > 0)

/** When a player's next problem comes, by their own turns, or nothing if the game ends first. It counts landings, so the turn they are about to roll is one of them. */
export function whenNext(state: GameState, player: Player): string | null {
  const { next } = player
  if (!next || next.in === 0) return null
  const playing = state.turnId === player.id
  const rolling = playing && state.phase === 'roll'
  if (next.in > rollsLeft(state, player)) return null
  const turns = next.in - (rolling ? 1 : 0)
  return turns === 0 ? 'this turn' : turns === 1 ? 'next turn' : `in ${turns} turns`
}

/** "Next problem, in 2 turns" with who it comes from beside it, or who is first in line until there is a dream. */
export function nextInLine(state: GameState, player: Player): { when: string; who: string } | null {
  const { next } = player
  if (!next) return null
  if (next.in === 0) return { when: 'First in line after the dream', who: named(next) }
  const when = whenNext(state, player)
  return when ? { when: `Next problem, ${when}`, who: named(next) } : null
}

const TO_THE_PRESS = 5 // landings to the next problem, when this one is for the press
const inFull = (cost?: number) => (cost ? `, ${shortMoney(cost)} to put it all right` : '')

/** Before a roll by somebody who has their dream. Every eighth landing is a problem, and halfway to it come the press. */
export function problemAhead(state: GameState, me: Player): string | null {
  const { next } = me
  const when = whenNext(state, me)
  if (!next || !when) return null
  const press = next.in === TO_THE_PRESS ? 'The press are waiting. ' : ''
  return `${press}${when === 'this turn' ? 'This turn brings a problem' : `A problem comes ${when}`}: ${named(next)}${inFull(next.cost)}.`
}
