import { money } from '../../net/money'
import type { Player } from '../../net/protocol'
import { plural } from './words'

/** What the next payday takes, or 0 if it brings something in. A pension waits for a month that can carry it. */
export function paydayCost({ finances: { cashflow, pension = 0 } }: Player, monthly = 0): number {
  return Math.max(0, -(cashflow + monthly + pension))
}

export interface Runway { loss: number; paydays: number }

/** For somebody losing money every month, how much and for how many paydays their savings cover it. The fresh start comes with the last of those. */
export function runwayOf(me: Player, { cash = 0, monthly = 0 } = {}): Runway | null {
  const loss = me.ring === 'inner' ? paydayCost(me, monthly) : 0
  return loss > 0 ? { loss, paydays: Math.floor(Math.max(0, me.cash + cash) / loss) } : null
}

export const runwayNow = ({ loss, paydays }: Runway) =>
  `You lose ${money(loss)} a month. ${paydays === 0 ? 'Your savings do not cover the next payday.' : `Your savings last ${plural(paydays, 'payday')}.`}`

export const runwayThen = ({ loss, paydays }: Runway) =>
  `You would lose ${money(loss)} a month. ${paydays === 0 ? 'Your savings would not cover one payday.' : `Your savings would last ${plural(paydays, 'payday')}.`}`

export const RUNNING_OUT = 'When your savings cannot cover another month, you get a fresh start: everything you bought is sold, what you borrowed is written off, and you miss two turns. A sale, a raise in what you earn or a loan repaid can come first.'
