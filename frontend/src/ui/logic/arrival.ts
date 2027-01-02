import { money } from '../../net/money'
import type { Player } from '../../net/protocol'
import { listOf } from './words'

/** What else changed on the way in, besides what each payday now brings. */
export function arrivalLines(me: Player, { paid, cleared, loans, tax, car, vat }: NonNullable<Player['carried']>): string[] {
  const settled = cleared > 0
    ? `The first, ${money(paid)}, has paid off the ${money(cleared)} you owed${loans.length ? ` (${listOf(loans)})` : ''}. The rest is in your cash.`
    : `The first, ${money(paid)}, is already in your cash.`
  const kept = [me.home && 'Your home is yours outright', me.cover && `${me.home ? 'your' : 'Your'} insurance will halve one overrun or court award`].filter((each): each is string => Boolean(each))
  return [
    `${settled} Your salary and monthly expenses have stopped.`,
    ...(tax ? [`You also settled ${money(tax)} with the Ministry of Brown Envelopes, out of what you had set aside and then that first payday. It wishes you well.`] : []),
    ...(vat ? [vat] : []),
    ...(car ? [car] : []),
    ...(kept.length ? [`${listOf(kept)}.`] : []),
    ...(me.holdings.some(({ kind }) => kind === 'shares') ? ['Your shares have multiplied, to keep up with everything else you own.'] : []),
  ]
}
