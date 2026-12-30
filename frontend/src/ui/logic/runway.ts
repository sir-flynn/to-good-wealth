import { money } from '../../net/money'
import type { Player } from '../../net/protocol'
import { plural } from './words'

/** What the next payday takes, or 0 if it brings something in. A pension waits for a month that can carry it, and VAT that is still in the till covers a short one. */
export function paydayCost({ finances: { cashflow, pension = 0 }, vat }: Player, monthly = 0): number {
  return Math.max(0, -(cashflow + monthly + pension + (vat?.inTill ?? 0)))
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

const FRESH_START = 'you get a fresh start: what you bought is sold, what you borrowed is written off, you miss two turns and lose up to 150 from your credit score'

/** What happens when savings run out. With too little for the next payday, a loan nobody chose comes first. */
export const runningOut = ({ paydays }: Runway) =>
  paydays === 0
    ? `First the bank makes you borrow the rest. That adds to every month and takes 40 off your credit score. If that is not enough, ${FRESH_START}.`
    : `With ${paydays === 1 ? 'that payday' : 'the last of those paydays'}, ${FRESH_START}. Any bill brings it sooner.`
