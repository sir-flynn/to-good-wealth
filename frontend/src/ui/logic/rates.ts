import { money } from '../../net/money'
import type { DealResult, Forecast, Player, Rates } from '../../net/protocol'
import type { Fact } from '../common/FactList'
import { LOWEST_RATE, ratedPayments, TOP_RATE } from './loans'
import { plural } from './words'

const POINT = 10 // the bank moves in whole points, and rates are in tenths
const DECISION_ROUNDS = 4

export const percent = (tenths: number) => `${tenths / 10}%`

/** Whether the bank's rate makes any difference to this player. */
export const owes = (me: Player) => me.ring === 'inner' && me.loans.some(({ id }) => id === 'home' || id === 'bank')

export const canFix = (rates: Rates, me: Player) => rates.offer && !me.fixed && owes(me)

/** The clues in a forecast, each with why it matters to the bank. */
export function clues({ prices, jobs, tone }: Forecast): Fact[] {
  return [
    { label: 'Shop prices', value: prices === 0 ? 'Same as last year' : `Up ${prices}% in a year`, explain: 'This is inflation: how much more things cost than a year ago. It is not a rate anybody can borrow at. When prices climb quickly, the bank tends to raise its rate, so that people borrow and spend less.' },
    { label: 'Jobs on offer', value: `${jobs > 0 ? 'Up' : 'Down'} ${Math.abs(jobs)}%`, explain: 'Plenty of jobs means people feel free to spend, which pushes prices up. Fewer jobs can lead the bank to cut its rate.' },
    { label: 'The governor', value: tone > 0 ? 'Sounds tough' : 'Sounds relaxed', explain: 'The person in charge drops hints before every decision. Governors have been known to change their minds.' },
  ]
}

/** What the player pays now, and how the rate behind it is set. */
export function rateFacts(rates: Rates, me: Player): Fact[] {
  return [
    { label: 'The bank\'s rate', value: percent(rates.base), explain: `Interest is what you pay for borrowing money. The Bank of Middling sets this rate and lenders add their own share on top. It stays between ${percent(LOWEST_RATE)} and ${percent(TOP_RATE)}.` },
    ...(owes(me) ? [{ label: 'Yours', value: me.fixed ? `Fixed at ${percent(me.rate ?? rates.fix)}` : 'Variable', explain: 'A variable rate follows the bank\'s, up or down. A fixed one stays put until the deal ends. This covers your mortgage and your bank loan. Your other loans never change.' }] : []),
    ...(rates.last ? [{ label: 'Last decision', value: decisionHeadline(rates.last), explain: `${rates.last.title}. ${rates.last.body}` }] : []),
    { label: 'Next decision', value: `In ${plural(rates.decisionIn, 'round')}`, explain: 'A round is one turn each. The bank then raises its rate by a point, cuts it by a point or leaves it alone.' },
    ...(owes(me) && !canFix(rates, me) ? [{ label: me.fixed ? 'Fixed deal ends' : 'Next fixed deals', value: `In ${plural(rates.dealsIn, 'round')}` }] : []),
  ]
}

/** The two choices side by side, as monthly payments. */
export function choices({ base, fix }: Rates, me: Player): Fact[] {
  const at = (rate: number) => money(ratedPayments(me, rate))
  return [
    { label: `Fixed at ${percent(fix)}`, value: at(fix), strong: true },
    { label: 'Variable now', value: at(base) },
    ...(base < TOP_RATE ? [{ label: 'Variable after a rise', value: at(base + POINT) }] : []),
    ...(base > LOWEST_RATE ? [{ label: 'Variable after a cut', value: at(base - POINT) }] : []),
  ]
}

export function decisionHeadline({ from, to }: NonNullable<Rates['last']>): string {
  if (from === to) return `Kept at ${percent(to)}`
  return `${percent(from)} to ${percent(to)}`
}

/** What fixing or not fixing turned out to be worth, once the deals have ended. */
export function dealHindsight({ fixed, rate, saved, paydays }: DealResult): string {
  const over = `over ${plural(paydays, 'payday')}`
  const amount = money(Math.abs(saved))
  if (saved === 0) return `Fixed and variable came to the same amount ${over}.`
  if (fixed) {
    return saved > 0
      ? `You fixed at ${percent(rate)} and saved ${amount} ${over}.`
      : `You fixed at ${percent(rate)}. Staying variable would have saved you ${amount} ${over}. That was the price of knowing.`
  }
  return saved > 0
    ? `You stayed variable. Fixing at ${percent(rate)} would have saved you ${amount} ${over}.`
    : `You stayed variable, which saved you ${amount} ${over} compared with fixing at ${percent(rate)}.`
}

/** Whether the bank changed its rate in this round of the table. */
const rateMoved = ({ last, decisionIn, offer }: Rates) => Boolean(last && last.from !== last.to && decisionIn === DECISION_ROUNDS && !offer)

/** What the bank's latest decision does to this player, whether or not it is anything. */
export function rateEffect(rates: Rates, { from, to }: NonNullable<Rates['last']>, me: Player): string {
  if (!owes(me)) return 'Nothing changes for you: you have no mortgage or bank loan.'
  if (me.fixed) return `Your rate stays at ${percent(me.rate ?? rates.fix)} for ${plural(rates.dealsIn, 'more round')}.`
  const change = ratedPayments(me, to) - ratedPayments(me, from)
  if (change === 0) return 'You owe too little for your payments to change.'
  return `Your payments go ${change > 0 ? 'up' : 'down'} ${money(Math.abs(change))} a month.`
}

/** How the last deals turned out, at the start of a turn on which there are new ones. */
export const dealNews = ({ offer }: Rates, { ring, lastDeal }: Player): string | null => (ring === 'inner' && offer && lastDeal ? dealHindsight(lastDeal) : null)

/** What is new about the rate they pay, at the start of a turn. Most turns, nothing is. */
export function rateNews(rates: Rates, me: Player): string | null {
  if (me.ring !== 'inner') return null
  if (rates.offer) return me.lastDeal?.fixed && !me.fixed && owes(me) ? `Your fixed deal has ended, so you now follow the bank's rate, ${percent(rates.base)}.` : null
  const { last } = rates
  if (!last || !rateMoved(rates)) return null
  const headline = `The bank's rate went ${last.to > last.from ? 'up' : 'down'} to ${percent(last.to)}.`
  return `${rateEffect(rates, last, me)} ${headline}` // what it means for them first, in case the rest is out of view
}
