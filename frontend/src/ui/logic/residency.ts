import { money } from '../../net/money'
import type { GameState, Player, Residency } from '../../net/protocol'
import type { Fact } from '../common/FactList'
import { sinceTheirRoll } from './closing'
import { listOf, plural } from './words'

/** What a stay would cost and might bring, for somebody deciding whether to move in. */
export function residencyFacts({ nightly, nights, cost, fee, longest }: Residency): Fact[] {
  return [
    { label: `${nights} nights at ${money(nightly)}`, value: money(cost), explain: `You pay the first month now. After that it comes out of every payday until you check out, for up to ${plural(longest, 'month')}.` },
    fee
      ? { label: 'A useful introduction', value: money(fee), explain: 'What meeting the right person would pay you. With a good reason to be there, the first month or two are likely to bring one. Later months rarely do. Without a good reason, it is unlikely from the start.' }
      : { label: 'A useful introduction', value: 'A stamp', explain: 'A guest with somewhere to go may take you along. With a good reason to be there, the first month or two are likely to bring a stamp. Later months rarely do. Without a good reason, it is unlikely from the start.' },
  ]
}

const outcome = ({ brought, months }: Residency) => {
  const stamps = months.flatMap(({ stamp }) => stamp ?? [])
  return listOf([brought > 0 ? money(brought) : '', stamps.length > 0 ? plural(stamps.length, 'stamp') : ''].filter(Boolean)) || 'nothing'
}

/** How the latest month went, for somebody deciding whether to stay on. */
export function monthNews({ place, months }: Residency): string {
  const last = months.at(-1)
  if (!last) return `You are staying at ${place.name}. Your first month is paid for.`
  const result = last.brought ? ` It paid you ${money(last.brought)}.` : last.stamp ? ` You have a stamp for ${last.stamp}.` : ''
  return `Your month at ${place.name}: ${last.text}${result}`
}

export const stayToDate = (stay: Residency) =>
  `So far, over ${plural(Math.max(1, stay.months.length), 'month')}: ${money(stay.spent)} spent, and ${outcome(stay)} to show for it.`

const WHY: Record<NonNullable<Residency['ended']>, string> = {
  left: 'You checked out of',
  full: 'You stayed as long as you could at',
  broke: 'You ran short of money, and had to leave',
  escaped: 'You left The Grind, and with it',
}

/** What the whole stay came to, and whether leaving sooner would have been better. */
export function stayHindsight(stay: Residency): string {
  const { place, months, cost, spent, brought, ended = 'left' } = stay
  const total = `${WHY[ended]} ${place.name}. You spent ${money(spent)}, and got ${outcome(stay)} out of it${brought > 0 ? `, which leaves you ${money(Math.abs(brought - spent))} ${brought >= spent ? 'up' : 'down'}` : ''}.`
  const useful = months.findLastIndex((month) => Boolean(month.brought || month.stamp)) + 1
  const wasted = months.length - Math.max(1, useful)
  if (wasted <= 0) return total
  return `${total} The last ${wasted === 1 ? 'month' : `${wasted} months`} brought nothing: checking out sooner would have saved ${money(wasted * cost)}.`
}

/** A stay that ended since this player last rolled. */
export const justLeft = (state: GameState, me: Player): Residency | null =>
  me.pastStay && sinceTheirRoll(state, me, me.pastStay.turn ?? 0) ? me.pastStay : null
