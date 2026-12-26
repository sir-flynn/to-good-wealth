import { money } from '../../net/money'
import type { Pension, Player } from '../../net/protocol'
import { plural } from './words'

// These match backend/internal/game/pension.go.
export const PENSION_RATES = [0, 2, 5, 8]
export const PENSION_SCALE = 50 // what each pound in the pot pays on leaving The Grind
const MATCHED = 2
const EMPLOYER_ADDS = 3
const FULL = 25_000
const LATER = 5

const AHEAD = 10
// Ten years of good and bad together average between these about three times in four.
const POOR_YEARS = 1.01
const KIND_YEARS = 1.13

export const isFull = (pension: Pension) => pension.pot >= FULL

export const contribution = (salary: number, rate: number) => ({
  own: Math.floor((salary * rate) / 100),
  employer: Math.floor((salary * Math.min(rate, MATCHED) * EMPLOYER_ADDS) / 100),
})

/** Whether there is enough left over each month to pay in at this rate. Paying in less is always allowed. */
export const canAfford = (me: Player, rate: number) =>
  rate <= (me.pension?.rate ?? 0) ||
  contribution(me.salary, rate).own <= me.finances.cashflow + (me.finances.pension ?? 0)

export function rateLabel(salary: number, rate: number): string {
  if (rate === 0) return 'Pay in nothing'
  const { own, employer } = contribution(salary, rate)
  return `${rate}%: ${money(own)} from you, ${money(employer)} from your employer`
}

function payoutAfter(pension: Pension, salary: number, growth: number): number {
  const { own, employer } = contribution(salary, pension.rate)
  let pot = pension.pot
  for (let year = 0; year < AHEAD; year++) pot = Math.min(FULL, pot * growth + own + employer)
  return Math.round((pot * PENSION_SCALE) / 1000) * 1000
}

/** An honest guess at the payout, which depends on years nobody has seen yet. */
export function forecast(pension: Pension, salary: number): string | null {
  if (pension.pot === 0 && pension.rate === 0) return null
  const now = money(pension.pot * PENSION_SCALE)
  if (isFull(pension)) return `The pot is full. It will pay you ${now} when you leave The Grind.`
  const [low, high] = [POOR_YEARS, KIND_YEARS].map((growth) => payoutAfter(pension, salary, growth))
  const range = low === high ? money(low) : `between ${money(low)} and ${money(high)}`
  return `If you left today it would pay you ${now}. After ${AHEAD} more paydays like this, usually ${range}.`
}

/** A nudge in a player's first few months, until they have made up their mind or let it go by. */
export function pensionHint({ ring, pension }: Player): string | null {
  if (ring !== 'inner' || !pension || pension.rate > 0 || pension.own > 0 || pension.years > 2) return null
  return 'Your job comes with a pension, and your employer will add to it. See Money and loans.'
}

const difference = (amount: number) => `${money(Math.abs(amount))} ${amount < 0 ? 'less' : 'more'}`

/** Where the payout came from, and what an earlier or later start would have made of the same years. */
export function pensionHindsight(pension: Pension): string[] {
  const { pot, own, employer, paid = 0, waited = 0, sooner = 0, soonerCost = 0, later = 0 } = pension
  if (own === 0) {
    if (sooner === 0) return []
    return [`You never paid into a pension. Putting in ${MATCHED}% from the first payday would have paid you ${money(sooner)}, for ${money(soonerCost)} less to spend along the way.`]
  }
  const growth = pot - own - employer
  const lines = [
    `Your pension paid out ${money(paid)}: a pot of ${money(pot)}, paid ${PENSION_SCALE} times over.`,
    `You put in ${money(own)}. Your employer added ${money(employer)}. ${growth < 0 ? `Bad years took away ${money(-growth)}.` : `Growth added ${money(growth)}.`}`,
  ]
  if (waited > 0) {
    lines.push(`You waited ${plural(waited, 'payday')} before starting. Starting at the first would have paid ${difference(sooner - paid)}, for ${money(soonerCost)} less to spend along the way.`)
  }
  lines.push(`Starting ${plural(LATER, 'payday')} later would have paid ${difference(later - paid)}.`)
  return lines
}
