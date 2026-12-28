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

/** With a price in front of them, how long savings last depends on the answer, so it is left to stand beside the price. */
export function runwayNow({ loss, paydays }: Runway, deciding = false): string {
  const lasts = paydays === 0 ? ' Your savings do not cover the next payday.' : deciding ? '' : ` Your savings last ${plural(paydays, 'payday')}.`
  return `You lose ${money(loss)} a month.${lasts}`
}

export const runwayThen = ({ loss, paydays }: Runway) =>
  `You would lose ${money(loss)} a month. ${paydays === 0 ? 'Your savings would not cover one payday.' : `Your savings would last ${plural(paydays, 'payday')}.`}`

/** What a fresh start takes. Every mention of one before it happens says all of this. */
export const FRESH_START = 'what you bought is sold, what you borrowed is written off, you miss two turns and your credit score drops by up to 150, so bank loans can cost more'

/** What happens when savings run out. With too little for the next payday, a loan nobody chose comes first. */
export const runningOut = ({ paydays }: Runway) =>
  paydays === 0
    ? `The bank makes you borrow what is missing. That adds to every month and takes 40 off your credit score. If you still cannot cover the month after, you get a fresh start: ${FRESH_START}.`
    : `${paydays === 1 ? 'With that payday' : 'With the last of those paydays'} comes a fresh start: ${FRESH_START}. That is if nothing else comes up. A bill would bring it sooner.`
