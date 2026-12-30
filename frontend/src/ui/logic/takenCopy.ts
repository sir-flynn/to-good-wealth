import { money } from '../../net/money'
import type { Card, Outcome, Player } from '../../net/protocol'
import { verdict } from './approach'
import { reputationNews } from './fame'

function companyNews({ effect, gain = 0, cashflow = 0, about = 'Your business' }: Card): string | null {
  switch (effect) {
    case 'float': return `The bell rings. ${about} is on the stock market, and you raised ${money(gain)}.`
    case 'grow': return `${about} now earns you ${money(cashflow)} more each month.`
    case 'windfall': return `${about} brought in ${money(gain)}.`
    case 'shrink': return `${about} now earns you ${money(-cashflow)} less each month.`
    case 'close': return cashflow > 0 ? `${about} has closed, and stops costing you ${money(cashflow)} a month.` : `${about} has closed. You lose its ${money(-cashflow)} a month.`
    default: return null
  }
}

/** What a purchase does to every month, loans and all, so that the two can be told apart. */
function bought({ kind, title, cashflow = 0 }: Card, { loans, finances }: Player): string {
  if (kind === 'shares') return `Bought. Your ${title} shares are under Stock market, with what you paid.`
  const pays = cashflow > 0 ? `It pays you ${money(cashflow)} a month.` : cashflow < 0 ? `It costs you ${money(-cashflow)} a month.` : 'It pays you nothing each month.'
  const payments = loans.reduce((sum, { payment }) => sum + payment, 0)
  const left = finances.cashflow
  return `Bought. ${pays} Each payday now ${left < 0 ? 'takes' : 'leaves you'} ${money(Math.abs(left))}${payments > 0 ? `, after ${money(payments)} for your loans` : ''}.`
}

/** A letter never moves a reputation, and the press give no reason for asking. */
const outcomeNews = ({ kind }: Card, outcome: Outcome) => [kind !== 'letter' && reputationNews(outcome), outcome.text, outcome.because].filter(Boolean).join(' ')

/** Confirms what saying yes has just done, for the player who said it. */
export function takenCopy(card: Card, me: Player): string | null {
  if (card.kind === 'approach') return verdict(card)
  if (!card.taken) return null
  switch (card.kind) {
    case 'splurge':
    case 'visit':
      return 'Stamped in your passport.'
    case 'giving':
      return 'Given. You choose how many dice to roll next turn.'
    case 'venture':
      return card.ownerId === me.id ? 'You own a stake here, and it is stamped in your passport.' : 'Stamped in your passport.'
    case 'company':
      return companyNews(card)
    case 'dream':
      return 'You won your dream. Now finish with the most points.'
    case 'meeting':
      return 'You are seeing each other. You will find out more at each payday.'
    case 'publicity':
    case 'problem':
    case 'letter':
      return card.publicity?.outcome ? outcomeNews(card, card.publicity.outcome) : null
    case 'craze':
      return null // it says what came of it itself
    case 'residency':
      return `You have moved in, and the first month is paid for. From your second payday, each one takes ${money(card.cost ?? 0)}. To stop that, check out before a roll.`
    default:
      return bought(card, me)
  }
}
