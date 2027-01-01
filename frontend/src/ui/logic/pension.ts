import { money } from '../../net/money'
import type { Pension, Player } from '../../net/protocol'
import { plural } from './words'

// These match backend/internal/game/pension.go.
export const PENSION_RATES = [0, 2, 5, 10]
export const PENSION_SCALE = 5 // what each pound in the pot pays, every payday in The Good Life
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

function paysAfter(pension: Pension, salary: number, growth: number): number {
  const { own, employer } = contribution(salary, pension.rate)
  let pot = pension.pot
  for (let year = 0; year < AHEAD; year++) pot = Math.min(FULL, pot * growth + own + employer)
  return Math.round((pot * PENSION_SCALE) / 1000) * 1000
}

/** An honest guess at what it will pay each payday, which depends on years nobody has seen yet. */
export function forecast(pension: Pension, salary: number): string | null {
  if (pension.pot === 0 && pension.rate === 0) return null
  const now = money(pension.pot * PENSION_SCALE)
  if (isFull(pension)) return `The pot is full. It will pay you ${now} every payday in The Good Life.`
  const [low, high] = [POOR_YEARS, KIND_YEARS].map((growth) => paysAfter(pension, salary, growth))
  const range = low === high ? money(low) : `between ${money(low)} and ${money(high)}`
  return `Leave today and it pays you ${now} every payday in The Good Life. After ${AHEAD} more paydays, usually ${range}.`
}

/** A nudge in a player's first few months, until they have made up their mind or let it go by. */
export function pensionHint({ ring, pension }: Player): string | null {
  if (ring !== 'inner' || !pension || pension.rate > 0 || pension.own > 0 || pension.years > 2) return null
  return 'Your job comes with a pension, and your employer will add to it. See Money and loans, under Pension and cover.'
}

const difference = (amount: number) => `${money(Math.abs(amount))} ${amount < 0 ? 'less' : 'more'}`

/** Where that income came from, and what an earlier or later start would have made of the same years. */
export function pensionHindsight(pension: Pension): string[] {
  const { pot, own, employer, paid = 0, waited = 0, sooner = 0, soonerCost = 0, later = 0 } = pension
  if (own === 0) {
    if (sooner === 0) return []
    return [`You never paid into a pension. Putting in ${MATCHED}% from the first payday would pay you ${money(sooner)} every payday now, for ${money(soonerCost)} less to spend along the way.`]
  }
  const growth = pot - own - employer
  const lines = [
    `Your pension pays you ${money(paid)} every payday: ${money(PENSION_SCALE)} for each pound of a ${money(pot)} pot.`,
    `You put in ${money(own)}. Your employer added ${money(employer)}. ${growth < 0 ? `Bad years took away ${money(-growth)}.` : `Growth added ${money(growth)}.`}`,
  ]
  if (waited > 0) {
    lines.push(`You waited ${plural(waited, 'payday')} before starting. Starting at the first would pay ${difference(sooner - paid)} each time, for ${money(soonerCost)} less to spend along the way.`)
  }
  lines.push(`Starting ${plural(LATER, 'payday')} later would pay ${difference(later - paid)} each time.`)
  return lines
}
