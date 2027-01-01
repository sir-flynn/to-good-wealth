import { hasDream } from '../../net/hasDream'
import type { GameState, Player, Race, Secret } from '../../net/protocol'
import { money, shortMoney } from '../../net/money'
import { hoursOf } from '../../lobby/hours'
import { MANY_PLAYERS, rollsLeft, turnsLeft } from './closing'
import { nextPart, offeredWords, waitsFor } from './landmarks'
import { inSentence } from './craze'
import { LOSSES } from './moments'
import { dreamGap, dreamOf, grindProgress, hasEscaped } from './progress'
import { scoreOf } from './standings'
import { listOf, plural } from './words'

/** One thing that would bring somebody more points. */
export interface Step {
  id: 'freedom' | 'broke' | 'dream' | 'kept' | 'reputation' | 'business' | 'case' | 'part'
  points: number
  /** What it takes, as a sentence of its own. */
  words: string
  /** The same in a few words, for a line that is always in view. */
  short: string
  /** How far along they are, 0 to 1. */
  done: number
}

const LONGEST_NAME = 100 // the highest that a reputation goes

/** The next rung of what somebody runs, or nothing at the top. */
function nextRung({ worth }: Race, pays: number): { from: number; to: number } | null {
  const at = worth.rungs.findIndex((rung) => rung > pays)
  return at < 0 ? null : { from: at === 0 ? 0 : worth.rungs[at - 1], to: worth.rungs[at] }
}

/** How many points what somebody runs brings, once it pays so much. */
export const pointsForPay = ({ worth }: Race, pays: number): number => worth.rungs.filter((rung) => pays >= rung).length * worth.rung

function toFreedom({ worth }: Race, me: Player): Step[] {
  const { passive, expenses } = me.finances
  const broke = me.comebacks?.find(({ kind, back }) => kind === 'broke' && !back)
  const out = hasEscaped(me)
  const gap = `${money(expenses - passive + 1)} a month`
  return [
    {
      id: 'freedom', points: worth.freedom, done: grindProgress(me),
      words: out ? 'Leave The Grind. You do at the start of your next turn.' : `Leave The Grind. You need another ${gap} coming in.`,
      short: out ? 'you leave next turn' : `another ${gap} and you are out`,
    },
    ...(broke ? [{ id: 'broke' as const, points: broke.points, done: grindProgress(me), words: 'Leave The Grind after going broke, which takes some doing.', short: 'leave after going broke' }] : []),
  ]
}

function toDream(state: GameState, me: Player): Step[] {
  const dream = dreamOf(state, me)
  const points = scoreOf(state, me.id)?.dreamWorth
  if (!dream || !points || hasDream(me)) return []
  const { cash, stamps } = dreamGap(me, dream)
  const needs = listOf([cash > 0 ? shortMoney(cash) : '', stamps > 0 ? plural(stamps, 'more stamp') : ''].filter(Boolean))
  const ready = me.reserved ? 'You can buy it at the start of your turn.' : 'You only have to reach it.'
  const share = Math.min(dream.stamps > 0 ? me.stamps.length / dream.stamps : 1, (me.cash + (me.reserved ?? 0)) / Math.max(1, me.cash + (me.reserved ?? 0) + cash))
  return [{ id: 'dream', points, done: Math.min(1, share), words: `Buy ${dream.name}. ${needs ? `You need ${needs}.` : ready}`, short: needs ? `your dream needs ${needs}` : me.reserved ? 'your dream is ready to buy' : 'reach your dream to buy it' }]
}

function toRung(race: Race, pays: number, coming: number): Step[] {
  const next = nextRung(race, pays + coming)
  if (!next) return []
  const gap = shortMoney(next.to - pays - coming)
  return [{
    id: 'kept', points: race.worth.rung, done: (pays + coming - next.from) / (next.to - next.from),
    words: `Have what you run pay ${gap} more each payday, so that it pays ${shortMoney(next.to)}.${coming > 0 ? ' That counts the work you have paid for.' : ''}`,
    short: `${gap} more a payday from what you run`,
  }]
}

function toName(race: Race, reputation: number): Step[] {
  const { nameFrom, nameStep, name } = race.worth
  const stride = nameStep * Math.max(1, Math.round(race.worth.rung / name)) // as far as brings as much as a step up the ladder, or the next point would always seem nearest
  const above = Math.max(0, reputation - nameFrom)
  const to = nameFrom + (Math.floor(above / stride) + 1) * stride
  const points = (Math.floor((to - nameFrom) / nameStep) - Math.floor(above / nameStep)) * name
  if (to > LONGEST_NAME) return []
  return [{ id: 'reputation', points, done: Math.max(0, 1 - (to - reputation) / stride), words: `Have a reputation of ${to}. Yours is ${reputation}.`, short: `reputation ${reputation} of ${to}` }]
}

function toComeBack(me: Player): Step[] {
  const things = me.holdings.reduce((sum, { cashflow }) => sum + cashflow, 0)
  return (me.comebacks ?? []).flatMap(({ kind, back, points, mark = 0 }): Step[] => {
    if (back || kind === 'broke') return []
    return kind === 'business'
      ? [{ id: 'business', points, done: mark > 0 ? Math.min(1, things / mark) : 0, words: `Come back from the business you lost: have your things pay ${money(mark)} in all. They pay ${money(things)}.`, short: `${money(Math.max(0, mark - things))} more and you are back from losing a business` }]
      : [{ id: 'case', points, done: mark > 0 ? Math.min(1, (me.fame?.reputation ?? 0) / mark) : 0, words: `Come back from the case you lost: pay it off, and have your reputation back at ${mark}.`, short: `reputation ${mark} again and you are back from losing in court` }]
  })
}

function toPart(state: GameState, { worth }: Race, me: Player): Step[] {
  const next = nextPart(state, me)
  if (!next) return []
  const { cost, landmark } = next
  const waits = waitsFor(state, me)
  const gap = cost - me.cash
  return [{
    id: 'part', points: worth.part, done: waits ? 0 : Math.min(1, me.cash / Math.max(1, cost)),
    words: `Pay for a part of ${offeredWords(state)}. It costs you ${shortMoney(cost)} today${waits ? `, and you can again from round ${waits}` : gap > 0 ? `, and you are ${shortMoney(gap)} short` : ''}.`,
    short: `a part of ${inSentence(landmark.name)}, ${shortMoney(cost)}`,
  }]
}

/**
 * Whether there are turns enough for it, once they are numbered. Leaving The Grind happens as a turn starts, so whoever is short, or is
 * already on their turn, needs another one after it. Every missing stamp takes a turn, and so does getting to a dream.
 */
function inTime(state: GameState, me: Player, { id }: Step): boolean {
  const turns = turnsLeft(state, me)
  if (turns === 0) return false
  if (id === 'part') return rollsLeft(state, me) > 0 // it is paid for before a roll
  if (id === 'freedom' || id === 'broke') return turns >= 2 || (hasEscaped(me) && state.turnId !== me.id)
  const dream = id === 'dream' && dreamOf(state, me)
  if (!dream) return true
  const gap = dreamGap(me, dream)
  return gap.stamps < turns && !(gap.cash > 0 && turns === 1)
}

/** Everything that would bring this player more points in the turns they have, whatever is nearest first. */
export function nextPoints(state: GameState, me: Player): Step[] {
  const { race } = state
  const score = scoreOf(state, me.id)
  if (!race || !score || state.encore) return []
  const steps = me.ring === 'inner'
    ? [...toFreedom(race, me), ...toComeBack(me)]
    : [...toDream(state, me), ...toPart(state, race, me), ...toRung(race, score.pays ?? 0, score.coming ?? 0), ...toName(race, me.fame?.reputation ?? 0), ...toComeBack(me)]
  return steps.filter((step) => inTime(state, me, step)).sort((a, b) => b.done - a.done)
}

/** How many points the whole course is: up to where the flag was planted, or to whoever has gone past it. */
const courseLength = ({ race, scores = [] }: GameState): number => Math.max(1, race?.planted ?? 0, race?.flag ?? 0, ...scores.map(({ total }) => total))

/** How far up the course somebody is, 0 to 1: what is theirs for good, and what they could lose again. */
export function alongTheCourse(state: GameState, id: string): { sure: number; loose: number } {
  const score = scoreOf(state, id)
  if (!score) return { sure: 0, loose: 0 }
  const loose = Math.min(score.total, (score.kept ?? 0) + Math.max(0, score.reputation))
  return { sure: (score.total - loose) / courseLength(state), loose: loose / courseLength(state) }
}

/** For somebody still in The Grind, how much of the way to the points for leaving it they have come. It is no points yet. */
export function onTheWayOut(state: GameState, id: string): number {
  const player = state.players.find((each) => each.id === id)
  if (!state.race || player?.ring !== 'inner') return 0
  return (grindProgress(player) * state.race.worth.freedom) / courseLength(state)
}

/** What everybody can see of somebody who has points to earn that are on no ladder: how near they are to leaving, and losses they may come back from. */
export function stillOpen(player: Player): string[] {
  return [
    ...(player.ring === 'inner' ? [`What they own covers ${Math.floor(grindProgress(player) * 100)}% of what they spend.`] : []),
    ...(player.comebacks ?? []).filter(({ back }) => !back).map(({ kind, points }) => `${plural(points, 'more point')} for coming back from ${LOSSES[kind]}.`),
  ]
}

const TOLD: Record<Secret['kind'], string> = { tax: 'Not declared', scheme: 'You joined', answer: 'You said it in public' }

/** Something of a player's own that may come out, with what it is. */
export const secretWords = ({ kind, title }: Secret): string => `${TOLD[kind]}: ${title}`

/** Where the flag is on that course. It moves only once it walks, or once somebody has gone past it. */
export const flagAt = (state: GameState): number => (state.race?.flag ?? 0) / courseLength(state)

/** What there is to know about the flag today. */
export function flagWords({ race, players }: GameState): string {
  if (!race) return ''
  const { flag, planted, walks, round, minutes } = race
  const after = players.length === 2 ? 'the other one of you has the last round alone, with two turns' : 'everybody has one more turn'
  const pace = minutes ? ` At the pace of this table there are about ${hoursOf(minutes)} to go.` : ''
  if (flag < planted) return `The flag began at ${planted}, and has come to ${flag}. It comes 5 closer every round now, whatever anybody does.${pace}`
  return `The first to ${flag} calls the last lap: that round is finished, and then ${after}. This is round ${round}. Should the game still be going in round ${walks}, the flag starts to walk towards you.${pace}`
}

/** Why whoever has the turn has another so soon. */
export function secondTurn({ race, players, turnId, phase, closing }: GameState, myId: string): { short: string; why: string } | null {
  if (!race?.second || phase === 'over') return null
  const mine = turnId === myId
  const name = players.find(({ id }) => id === turnId)?.name ?? 'Somebody'
  if (closing?.left === 1) return {
    short: mine ? 'You go again: this is your second turn of the round, and your last.' : `${name} goes again.`,
    why: 'With two players, whoever did not reach the flag has the last round alone, with two turns.',
  }
  const who = players.length >= MANY_PLAYERS ? 'the last two' : 'whoever is last'
  return {
    short: mine ? 'You go again: this is your second turn of the round.' : `${name} goes again, to catch up.`,
    why: `Once somebody has left The Grind, ${who} in it ${who === 'the last two' ? 'have' : 'has'} two turns a round. It stops when ${mine ? 'your' : 'their'} things pay nearly all of what ${mine ? 'you' : 'they'} spend.`,
  }
}
