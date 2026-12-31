import type { Comeback, Moment, Source } from '../../net/protocol'
import { money, shortMoney } from '../../net/money'

const ORDINALS = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth']
export const ordinal = (place: number) => ORDINALS[place - 1] ?? 'last'

export const LOSSES: Record<Comeback['kind'], string> = { business: 'losing a business', case: 'losing in court', broke: 'going broke' }

/** One of the best moments of a game, as the board would tell it. The round stands beside it. */
export function momentWords({ kind, amount = 0, what = '', from = 0 }: Moment): string {
  switch (kind) {
    case 'out': return 'Left The Grind'
    case 'dream': return `Bought ${what || 'the dream'}`
    case 'back': return `Came back from ${LOSSES[what as Comeback['kind']] ?? 'a real loss'}`
    case 'flag': return 'Reached the flag before anybody else'
    case 'climbed': return `Was ${ordinal(from)}, ${amount} points behind, and did not give up`
    case 'court': return `Won in court against ${what}${amount > 0 ? `, ${money(amount)}` : ''}`
    case 'deal': return `Bought ${what || 'something big'} for ${shortMoney(amount)}`
    case 'floated': return `Took ${what || 'a business'} to the stock market`
    case 'payday': return `Best payday: ${shortMoney(amount)}`
    case 'honour': return what ? `Was made a ${what === 'dame' ? 'Dame' : 'Sir'} by the Palace` : 'Was honoured by the Palace'
  }
}

/** What did most for somebody, for one line on the podium. */
export const MADE: Record<Source, string> = {
  freedom: 'Getting out of The Grind did most for them.',
  dream: 'Their dream did most for them.',
  kept: 'What they run did most for them.',
  comebacks: 'Getting up again did most for them.',
  lasting: 'What they built for everybody did most for them.',
  reputation: 'A good name did most for them.',
  quarters: 'The quarters they ran did most for them.',
}

export const madeWords = (by: Source, mine: boolean) => (mine ? MADE[by].replace('for them', 'for you').replace('Their dream', 'Your dream').replace('they ', 'you ') : MADE[by])
