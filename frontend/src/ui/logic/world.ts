import { money } from '../../net/money'
import type { Dream, GameState, Player, World } from '../../net/protocol'
import { priceNow } from '../../net/priceNow'
import { plural } from './words'

/** Short enough for a line that is always in view. Nothing once it is over. */
export function worldClock({ phase, left }: World): string | null {
  if (phase === 'over') return null
  if (phase === 'coming') return left === 1 ? 'Arrives next round' : `Arrives in ${plural(left, 'round')}`
  return left === 1 ? 'Last round of it' : `${plural(left, 'round')} left`
}

/** How it touches paydays in The Good Life, which goes by hotels. */
const cut = ({ outer }: GameState, { id }: Player) =>
  outer.some(({ kind, ownerId }) => kind === 'venture' && ownerId === id) ? 'each payday is 5% smaller for each hotel you own, up to 30%' : 'it takes nothing from anybody who owns no hotels, like you'

/** What it does to somebody, or is about to. */
export function worldEffect({ phase, left }: World, state: GameState, me: Player): string | null {
  const outside = me.ring === 'outer'
  if (phase === 'over') return outside ? 'Paydays are whole again.' : null
  if (phase === 'on') return outside ? `While it lasts, ${cut(state, me)}.` : null
  const when = `It arrives ${left === 1 ? 'next round' : `in ${plural(left, 'round')}`} and lasts three.`
  return `${when} ${outside ? `Until it ends, ${cut(state, me)}.` : 'It will cost you one bill of 5% of your salary.'}`
}

/** The round in which it makes the news, or arrives. */
export const isNewsToday = ({ phase, left }: World) => (phase === 'coming' && left === 2) || (phase === 'on' && left === 3)

/** The first sentence of what is in the papers, and the rest of it. */
export function headlineOf({ body }: World): [string, string] {
  const end = body.indexOf('. ') + 1
  return end ? [body.slice(0, end), body.slice(end)] : [body, '']
}

/** What it has cost somebody so far, and what being ready did for them. */
export function worldCost({ lines, phase }: World, id: string): string | null {
  const line = lines.find(({ playerId }) => playerId === id)
  if (!line) return null
  return `It ${phase === 'over' ? '' : 'has '}cost you ${money(line.cost)}, because ${line.why}.${line.ready ? ` It would have been double, but ${line.ready}.` : ''}`
}

/** For somebody who still wants a dream, what waiting for it has saved them. */
export const dreamCheaper = (dream: Dream): string | null =>
  dream.now ? `${dream.name} costs ${money(priceNow(dream))} until the end, down from ${money(dream.price)}.` : null
