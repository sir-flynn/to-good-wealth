import { money } from '../../net/money'
import type { Dream, GameState, NameId } from '../../net/protocol'
import { priceNow } from '../../net/priceNow'
import { standingNow } from '../logic/closing'
import { missing } from '../logic/passed'
import { NAMES } from '../logic/standing'
import { scoreOf } from '../logic/standings'
import { plural } from '../logic/words'
import { comebackWords } from '../race/comebackWords'
import type { PublicPlayer } from '../table/public'

// What a place card says of somebody, out of what everybody may read.

const DOUBTED_BELOW = 30
const TRUSTED_FROM = 60
const calledAt = (reputation: number): NameId => (reputation < DOUBTED_BELOW ? 'doubted' : reputation >= TRUSTED_FROM ? 'trusted' : 'known')

const capital = (words: string) => words.charAt(0).toUpperCase() + words.slice(1)

/** "Level 3rd of 6" */
export const placeWords = (state: GameState, id: string): string => (scoreOf(state, id) ? capital(standingNow(state, id)) : '')

/** "47, Known" */
export const nameWords = ({ fame }: PublicPlayer): string | null => (fame ? `${fame.reputation}, ${NAMES[calledAt(fame.reputation)]}` : null)

/** As far as the server tells how near somebody else is to leaving The Grind: see `seenFinances` there. */
const TOLD_TO = 90

/** How much of the way out of The Grind they have come, which is on everybody's card. */
export function coversWords({ finances: { passive, expenses } }: PublicPlayer, me: boolean): string {
  const percent = expenses > 0 ? Math.max(0, Math.min(100, Math.floor((passive / expenses) * 100))) : 100
  return me ? `What you own covers ${percent}% of what you spend` : `What they own covers ${percent < TOLD_TO ? `${percent}%` : `${TOLD_TO}% or more`} of what they spend`
}

/** What they are up to, when that is more than waiting for their turn. */
export function busyWords(them: PublicPlayer, state: GameState, me: boolean): string | null {
  if (!them.bot && !them.connected) return them.asleep ? 'Gone to bed' : 'Lost their connection'
  if (state.phase === 'over') return null // nobody has a turn any more
  if (them.still) return 'Gone quiet'
  if (them.id === state.turnId) return me ? 'Your turn' : 'Playing now'
  return them.skipTurns > 0 ? missing(them.skipTurns, them.skipWhy) : null
}

export const dreamOfThem = (state: GameState, them: PublicPlayer): Dream | undefined => state.dreams.find(({ id }) => id === them.dreamId)

/** "£2,190,000 and 3 stamps" still to go, or nothing once it is theirs. */
export function toGoWords(them: PublicPlayer, dream: Dream): string | null {
  if (them.dreamTurn) return null
  const [cash, stamps] = [priceNow(dream) - them.cash, dream.stamps - them.stamps.length]
  return [cash > 0 ? money(cash) : '', stamps > 0 ? plural(stamps, 'stamp') : ''].filter(Boolean).join(' and ') || 'Only to reach it'
}

/** How far along to it they are, 0 to 1, the money and the stamps alike. */
export function towards(them: PublicPlayer, dream: Dream): number {
  const share = (part: number, whole: number) => (whole > 0 ? Math.max(0, Math.min(1, part / whole)) : 1)
  return them.dreamTurn ? 1 : (share(them.cash, priceNow(dream)) + share(them.stamps.length, dream.stamps)) / 2
}

export const runsWords = ({ quarters = [] }: GameState, { id }: PublicPlayer): string => quarters.filter(({ runnerId }) => runnerId === id).map(({ name }) => name).join(', ')

/** What would bring them their next points, as far as anybody can tell, and what there is for coming back from a loss. */
export function nextWords(state: GameState, them: PublicPlayer, me: boolean): string[] {
  const { race, encore } = state
  const score = scoreOf(state, them.id)
  if (!race || !score || encore || state.phase === 'over') return []
  const { rungs, rung, freedom } = race.worth
  const pays = (score.pays ?? 0) + (score.coming ?? 0)
  const next = rungs.find((each) => each > pays)
  const [whose, run] = me ? ['Your', 'you run'] : ['Their', 'they run']
  return [
    ...(them.ring === 'inner' ? [`${whose} next ${freedom} points: leaving The Grind.`] : next ? [`${whose} next ${rung} points: ${money(next - pays)} more a payday from what ${run}.`] : []),
    ...comebackWords(them).map((line) => `${line}.`),
  ]
}
