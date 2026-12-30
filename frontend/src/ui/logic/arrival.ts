import { money } from '../../net/money'
import type { Player } from '../../net/protocol'
import { listOf } from './words'

/** What else changed on the way in, besides what each payday now brings. */
export function arrivalLines(me: Player, { paid, cleared, loans }: NonNullable<Player['carried']>): string[] {
  const settled = cleared > 0
    ? `The first payday was ${money(paid)}. It paid off what you owed, ${money(cleared)} in all${loans.length ? ` (${listOf(loans)})` : ''}, and the rest is in your cash.`
    : `The first payday, ${money(paid)}, is already in your cash.`
  return [
    `${settled} Your salary and your monthly expenses are behind you.`,
    ...(me.home ? ['Your home is yours outright.'] : []),
    ...(me.cover ? ['Your insurance is paid up, and will halve the next overrun or court award.'] : []),
  ]
}
