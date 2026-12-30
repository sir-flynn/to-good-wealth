import { money } from '../../net/money'
import type { GameState, GroundKind, Player, Suit } from '../../net/protocol'

/** Somebody at the table, or who was: a case outlives whoever leaves. */
export const nameOf = ({ players }: Pick<GameState, 'players'>, id: string) => players.find((player) => player.id === id)?.name ?? 'Somebody who has left'

/** What a case is about, after "over". */
export const SUBJECT: Record<GroundKind, string> = {
  works: 'cheap building work next door', staff: 'hiring people away', stay: 'a run-down hotel', unpaid: 'a bill that was not paid in full',
}

/** What was done, for whoever did it. The server words it for whoever was harmed. */
const DEED: Record<GroundKind, (victim: string) => string> = {
  works: (victim) => `You had building work done on the cheap, and ${victim} next door lost money by it.`,
  staff: (victim) => `You hired people away from ${victim}, whose year was the worse for it.`,
  stay: (victim) => `You let your hotel run down, and ${victim} stayed there.`,
  unpaid: (victim) => `You did not pay your suppliers in full, and ${victim} was one of them.`,
}

export const deed = ({ kind, fromId }: Pick<Suit, 'kind' | 'fromId'>, state: GameState) => DEED[kind](nameOf(state, fromId))

const standingOf = (state: GameState, id: string) => state.players.find((player) => player.id === id)?.standing?.name

/** How far names help this player in court: a trusted one brings a witness, and a doubted one gives the other side theirs. Two cancel out. */
export function witness(state: GameState, me: Player, otherId: string): string | null {
  const other = standingOf(state, otherId)
  const mine = Number(me.standing?.name === 'trusted' || other === 'doubted')
  const theirs = Number(other === 'trusted' || me.standing?.name === 'doubted')
  if (mine === theirs) return null
  return mine ? 'A witness will speak for you.' : `A witness will speak for ${nameOf(state, otherId)}.`
}

export interface Verdict {
  title: string
  /** What changed hands, or empty. */
  money: string
  /** What it did to this player's name, or empty. */
  name: string
  /** Of this player's side winning, as the facts stood, if it was heard. */
  odds: string
}

const byName = (change: number) => (change === 0 ? '' : `Your name goes ${change > 0 ? 'up' : 'down'} by ${Math.abs(change)}.`)

function titleOf({ outcome }: Suit, sued: boolean, other: string): string {
  switch (outcome?.result) {
    case 'settled': return sued ? `You settled with ${other}` : `${other} settled with you`
    case 'sorry': return sued ? `You said sorry to ${other}` : `${other} said sorry to you`
    default: return (outcome?.result === 'won') === sued ? `You lost in court to ${other}` : `You won in court against ${other}`
  }
}

/** How a case ended, for one of the two players in it. */
export function verdictOf(suit: Suit, state: GameState, me: Player): Verdict | null {
  const { outcome, fromId, toId } = suit
  if (!outcome) return null
  const sued = toId === me.id
  const other = nameOf(state, sued ? fromId : toId)
  const gain = sued ? -outcome.paid : outcome.paid
  const chance = outcome.chance === undefined ? null : sued ? 100 - outcome.chance : outcome.chance
  return {
    title: titleOf(suit, sued, other),
    money: gain === 0 ? '' : gain > 0 ? `${other} pays you ${money(gain)}.` : `You pay ${other} ${money(-gain)}.`,
    name: byName(outcome.changes.filter(({ playerId }) => playerId === me.id).reduce((sum, { change }) => sum + change, 0)),
    odds: chance === null ? '' : `On these facts you had ${chance} chances in 100.`,
  }
}

/** The player's own cases, newest last. */
export const casesOf = ({ suits = [] }: Pick<GameState, 'suits'>, me: Player) => suits.filter(({ fromId, toId }) => fromId === me.id || toId === me.id)

/** Where a case under way has got to. */
export function progressOf({ phase, fromId, toId }: Suit, state: GameState, me: Player): string {
  if (phase === 'over') return ''
  if (phase === 'fighting') return `It is decided at the start of ${fromId === me.id ? 'your' : `${nameOf(state, fromId)}'s`} next turn. Nobody has to do anything.`
  return toId === me.id ? 'You answer it at the start of your turn.' : `${nameOf(state, toId)} has to answer at the start of their next turn.`
}

/** A player's cases that are under way, where the next move is not theirs. */
export const openCases = (state: GameState, me: Player) =>
  casesOf(state, me).filter(({ phase, toId }) => phase === 'fighting' || (phase === 'served' && toId !== me.id))
