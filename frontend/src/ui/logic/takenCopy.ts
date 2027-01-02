import { money } from '../../net/money'
import type { Card, Outcome, Player } from '../../net/protocol'
import { monthlyGain } from './cardMoney'
import { verdict } from './approach'
import { spinNews } from './casino'
import { reputationNews } from './fame'
import { mendingNews, mendingOf } from './mending'
import { periodOf } from './words'

function companyNews({ effect, gain = 0, cashflow = 0, about = 'Your business', sale }: Card, period: string): string | null {
  switch (effect) {
    case 'float': return `The bell rings. ${about} is on the stock market, and you raised ${money(gain)}${sale?.tax ? `, or ${money(sale.net)} after tax` : ''}.`
    case 'grow': return `${about} now earns you ${money(cashflow)} more each ${period}.`
    case 'windfall': return `${about} brought in ${money(gain)}.`
    case 'shrink': return `${about} now earns you ${money(-cashflow)} less each ${period}.`
    case 'close': return cashflow > 0 ? `${about} has closed, and stops costing you ${money(cashflow)} a ${period}.` : `${about} has closed. You lose its ${money(-cashflow)} a ${period}.`
    default: return null
  }
}

/** What was bought, if it turned out to have the card's snag. Its own figures are the true ones. */
export const withSnag = ({ snag }: Card, { holdings }: Player) => (snag ? holdings.findLast((holding) => holding.snag === snag) : undefined)

/** The same in The Good Life, where there are no loans, and a snag means that it pays less than was said. */
function boughtOut(card: Card, me: Player): string {
  const pays = withSnag(card, me)?.cashflow ?? card.cashflow ?? 0
  return `Bought. It pays you ${money(pays)} each payday, which now comes to ${money(me.outerIncome)}.`
}

/** What a purchase does to every month, loans and all, so that the two can be told apart. */
function bought(card: Card, me: Player): string {
  const { kind, title } = card
  const { loans, finances } = me
  const cashflow = monthlyGain(card, me)
  if (kind === 'shares') return `Bought. Your ${title} shares are under Stock market, with what you paid.`
  const pays = cashflow > 0 ? `It pays you ${money(cashflow)} a month.` : cashflow < 0 ? `It costs you ${money(-cashflow)} a month.` : 'It pays you nothing each month.'
  const payments = loans.reduce((sum, { payment }) => sum + payment, 0)
  const left = finances.cashflow
  return `Bought. ${pays} Each payday now ${left < 0 ? 'takes' : 'leaves you'} ${money(Math.abs(left))}${payments > 0 ? `, after ${money(payments)} for your loans` : ''}.`
}

/** A letter with nothing in it moves no reputation, and the press give no reason for asking. */
const outcomeNews = ({ kind }: Card, outcome: Outcome) => [(kind !== 'letter' || outcome.change !== 0) && reputationNews(outcome), outcome.text, outcome.because].filter(Boolean).join(' ')

/** Confirms what saying yes has just done, for the player who said it. */
export function takenCopy(card: Card, me: Player, encore = false): string | null {
  if (card.kind === 'approach') return verdict(card)
  const settled = mendingOf(card)?.outcome
  if (settled) return [mendingNews(card), settled.text].filter(Boolean).join(' ')
  if (card.row) return card.row.outcome?.text ?? null
  if (card.casino) return card.casino.last ? spinNews(card.casino.last) : null
  if (!card.taken) return null
  switch (card.kind) {
    case 'splurge':
    case 'visit':
      return 'Stamped in your passport.'
    case 'giving':
      return `Given. You choose how many dice to roll next turn.${me.ring === 'outer' ? ' People think better of you.' : ''}`
    case 'venture':
      return card.ownerId === me.id ? 'You own a stake here, and it is stamped in your passport.' : 'Stamped in your passport.'
    case 'company':
      return companyNews(card, periodOf(me))
    case 'dream':
      return `You won your dream.${encore ? '' : ' Now finish with the most points.'}`
    case 'meeting':
      return 'You are seeing each other. You will find out more at each payday.'
    case 'publicity':
    case 'problem':
    case 'caller':
    case 'letter':
      return card.publicity?.outcome ? outcomeNews(card, card.publicity.outcome) : null
    case 'craze':
    case 'repair':
    case 'casino':
    case 'car':
    case 'hobby':
    case 'tax':
    case 'last':
    case 'backing':
      return null // it says what came of it itself
    case 'residency':
      return `You have moved in, and the first month is paid for. From your second payday, each one takes ${money(card.cost ?? 0)}. To stop that, check out before a roll.`
    default:
      return me.ring === 'outer' && card.kind !== 'shares' ? boughtOut(card, me) : bought(card, me)
  }
}
