import { money } from '../../net/money'
import type { Dream, Player, World } from '../../net/protocol'
import { priceNow } from '../../net/priceNow'
import { plural } from './words'

/** Short enough for a line that is always in view. Nothing once it is over. */
export function worldClock({ phase, left }: World): string | null {
  if (phase === 'over') return null
  if (phase === 'coming') return left === 1 ? 'Arrives next round' : `Arrives in ${plural(left, 'round')}`
  return left === 1 ? 'Last round of it' : `${plural(left, 'round')} left`
}

const CUT = 'Each payday is 5% smaller for each hotel you own, up to 30%.'

/** What it does to somebody, or is about to. */
export function worldEffect({ phase, left }: World, { ring }: Player): string | null {
  if (phase === 'over') return ring === 'outer' ? 'Paydays are whole again.' : null
  if (phase === 'coming') {
    const when = `It arrives ${left === 1 ? 'next round' : `in ${plural(left, 'round')}`} and lasts three.`
    return `${when} ${ring === 'inner' ? 'It will cost you one bill of 5% of your salary.' : `Until it ends, ${CUT.charAt(0).toLowerCase()}${CUT.slice(1)}`}`
  }
  return ring === 'inner' ? null : CUT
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
