import { money } from '../../net/money'
import type { GameState, Insurance, PastCover, Player, Policy, Quote } from '../../net/protocol'
import type { Fact } from '../common/FactList'
import { LOAN_STEP, monthlyPayment } from './loans'
import { plural } from './words'

const NONE: Insurance = { quote: null, policies: [], past: [] }
export const coverOf = (me: Player): Insurance => me.insurance ?? NONE

/** What a quote costs and what it might pay, each with how to weigh it up. */
export function quoteFacts({ premium, months, excess, limit, typical, claims, customers }: Quote): Fact[] {
  return [
    { label: 'Premium', value: `${money(premium)} a month`, explain: 'What you pay to be covered, whether or not anything goes wrong. It counts as an expense, so it makes The Grind a little harder to leave.' },
    { label: `Cost over ${plural(months, 'month')}`, value: money(premium * months), strong: true, explain: 'You sign up for all of it, from your next payday. You can pay the rest early, but you cannot hand the cover back.' },
    { label: 'Most it pays', value: money(limit), explain: 'For any one claim. It is fixed when you sign up, even if your costs grow later.' },
    ...(excess > 0 ? [{ label: 'You pay the first', value: money(excess), explain: 'This is the excess: your share of every claim. A big one makes cover cheaper, and small claims pointless.' }] : []),
    { label: 'Claims made', value: `${claims} by ${customers} customers`, explain: 'What their last customers claimed over the same length of cover. Times the usual payout, shared among them all, it is what cover gives back on average. The rest pays for the insurer, and for your sleep.' },
    { label: 'Usual payout', value: money(typical), explain: 'What a typical claim was paid, once the customer had covered their own share.' },
  ]
}

/** What the worst of it would do to this player without cover. */
export function withoutCover({ loss }: Quote, me: Player): string {
  const { cash } = me
  if (cash >= loss) return `The worst it covers would cost you ${money(loss)}. You have ${money(cash)}, so you could pay that yourself.`
  const borrow = Math.ceil((loss - cash) / LOAN_STEP) * LOAN_STEP
  return `The worst it covers would cost you ${money(loss)}. You have ${money(cash)}, so you would have to borrow ${money(borrow)}, at ${money(monthlyPayment(me, borrow))} a month.`
}

export function policyLine({ live, months, premium, left, limit, excess }: Policy): string {
  const when = live ? `${plural(months, 'month')} of cover left` : 'Cover starts at your next payday'
  const cost = left > 0 ? `${money(premium)} a month` : 'nothing more to pay'
  return `${when}, ${cost}. Pays up to ${money(limit)} a claim${excess > 0 ? `, after the first ${money(excess)}` : ''}.`
}

export const toDate = ({ paid, claimed }: Policy) => `So far you have paid ${money(paid)} and claimed ${money(claimed)}.`

/** What taking cover, or turning it down, came to in the end. A bad result is not the same as a bad decision. */
export function coverHindsight({ name, taken, paid, claimed }: PastCover): string {
  const gap = money(Math.abs(claimed - paid))
  if (taken) {
    if (claimed === 0) return `You paid ${money(paid)} for ${name} and never claimed. That is not a mistake by itself: you paid not to worry.`
    if (claimed > paid) return `You paid ${money(paid)} for ${name} and it paid you ${money(claimed)}. You came out ${gap} ahead.`
    if (claimed === paid) return `You paid ${money(paid)} for ${name} and got exactly that back.`
    return `You paid ${money(paid)} for ${name} and it paid you ${money(claimed)}. Being covered cost you ${gap}.`
  }
  if (claimed === 0) return `You turned down ${name}. It would have cost ${money(paid)} and paid nothing. You kept the money.`
  if (claimed > paid) return `You turned down ${name}. It would have cost ${money(paid)} and paid ${money(claimed)}. Going without cost you ${gap} this time.`
  if (claimed === paid) return `You turned down ${name}. It would have paid back exactly what it cost.`
  return `You turned down ${name}. It would have cost ${money(paid)} and paid ${money(claimed)}. Covering yourself saved you ${gap}.`
}

/** Cover that ended since this player last rolled. */
export const justEnded = (state: GameState, me: Player): PastCover[] =>
  me.ring === 'inner' ? coverOf(me).past.filter(({ turn }) => state.turnNo - turn <= state.players.length) : []
