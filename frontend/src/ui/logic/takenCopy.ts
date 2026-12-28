import { money } from '../../net/money'
import type { Card, Outcome } from '../../net/protocol'
import { verdict } from './approach'
import { reputationNews } from './fame'

function companyNews({ effect, gain = 0, cashflow = 0 }: Card): string | null {
  switch (effect) {
    case 'float': return `The bell rings. You raised ${money(gain)}, and the company is listed.`
    case 'grow': return `You are ${money(cashflow)} better off each month.`
    case 'windfall': return `${money(gain)} came in.`
    case 'shrink': return `You are ${money(-cashflow)} worse off each month.`
    case 'close': return cashflow > 0 ? `It has closed, and stops costing you ${money(cashflow)} a month.` : `It has closed. You lose its ${money(-cashflow)} a month.`
    default: return null
  }
}

/** A letter never moves a reputation, and the press give no reason for asking. */
const outcomeNews = ({ kind }: Card, outcome: Outcome) => [kind !== 'letter' && reputationNews(outcome), outcome.text, outcome.because].filter(Boolean).join(' ')

/** Confirms what saying yes has just done, for the player who said it. */
export function takenCopy(card: Card, myId: string): string | null {
  if (card.kind === 'approach') return verdict(card)
  if (!card.taken) return null
  switch (card.kind) {
    case 'splurge':
    case 'visit':
      return 'Stamped in your passport.'
    case 'giving':
      return 'Given. You choose how many dice to roll next turn.'
    case 'venture':
      return card.ownerId === myId ? 'You own a stake here, and it is stamped in your passport.' : 'Stamped in your passport.'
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
      return 'You have moved in. The first month is paid for, and you can check out at the start of any turn after your next payday.'
    default:
      return 'Bought. It is on your books now.'
  }
}
