import type { Card, PlaceCategory, Player } from '../../net/protocol'
import { money } from '../../net/money'
import { inSteps } from './loans'
import { plural } from './words'

const GO: Record<PlaceCategory, string> = {
  restaurant: 'Go for dinner',
  hotel: 'Check in',
  bar: 'Go for the evening',
  club: 'Go as a guest',
  harbour: 'Go to the harbour',
  airfield: 'Fly there',
  store: 'Go shopping',
  landmark: 'Go and see it',
}

export interface OfferCopy { accept: string; decline: string; reward: string }

const hasStamp = (player: Player, name: string) => player.stamps.some((stamp) => stamp.name === name)
// The names the server gives these two stamps.
const gaveBefore = (me: Player) => hasStamp(me, me.ring === 'outer' ? 'Founded a good cause' : 'Gave back')

function givingReward(me: Player): string {
  const now = `You can roll ${me.ring === 'outer' ? 'one to three' : 'one or two'} dice next turn${gaveBefore(me) ? '' : ', and you get a passport stamp'}.`
  const later = ' Once you have your dream, people remember it, and it halves the harm of one answer that goes badly wrong.'
  const soFar = me.goodwill ? ` You have ${plural(me.goodwill, 'gift')} saved up for that already.` : ''
  const owing = me.loans.some(inSteps) ? ' Clearing what you have borrowed first is a perfectly good answer.' : ''
  return now + later + soFar + owing
}

/** What the next stage would do for one of the player's companies. It stands with the figures, not above the buttons, so that the story is what scrolls. */
export function stageReward(card: Card, me: Player): string {
  if (card.effect !== 'float') return `Adds ${money(card.cashflow ?? 0)} a month, and could later join the stock market.`
  return `Raises ${money(card.gain ?? 0)} in cash. You keep the income${hasStamp(me, 'Rang the bell') ? '' : ', and get a passport stamp'}.`
}

/** Wording for the cards a player may simply say yes or no to. */
export function offerCopy(card: Card, me: Player): OfferCopy {
  switch (card.kind) {
    case 'property':
    case 'business':
    case 'shares':
      return { accept: 'Buy it', decline: 'Leave it', reward: '' }
    case 'giving':
      return { accept: `Give ${money(card.cost ?? 0)}`, decline: 'Not now', reward: givingReward(me) }
    case 'venture':
      return { accept: 'Buy a stake', decline: 'Leave it', reward: `Adds ${money(card.cashflow ?? 0)} to every payday, and other players pay you to stay.${card.place && hasStamp(me, card.place.name) ? '' : ' You get a passport stamp too.'}` }
    case 'company':
      return card.effect === 'float' ? { accept: 'Ring the bell', decline: 'Stay private', reward: '' } : { accept: 'Grow the business', decline: 'Stay small', reward: '' }
    case 'approach':
      return { accept: `Put in ${money(card.cost ?? 0)}`, decline: 'Turn it down', reward: '' }
    case 'residency':
      if ((card.cost ?? 0) > me.cash) return { accept: 'Move in', decline: 'Go home', reward: '' } // the figures say it, and leave room for a loan
      return { accept: `Move in, ${money(card.cost ?? 0)} a month`, decline: 'Go home', reward: `You pay for the first month now.${card.place && hasStamp(me, card.place.name) ? '' : ' Moving in earns a passport stamp.'}` }
    case 'meeting':
      return { accept: 'See them again', decline: 'Leave it there', reward: 'You find out a little more at each payday. You can part, or marry, at the start of any turn.' }
    case 'repair':
    case 'car':
      return { accept: '', decline: 'Leave it', reward: '' }
    case 'casino':
      return { accept: '', decline: 'Walk away', reward: '' }
    case 'last':
      return { accept: '', decline: 'Keep it running', reward: '' }
    case 'dream':
      return { accept: 'Buy it', decline: 'Not yet', reward: '' }
    default:
      return {
        accept: card.place ? GO[card.place.category] : 'Go',
        decline: 'Stay in',
        reward: card.place && hasStamp(me, card.place.name) ? 'You already have this stamp.' : 'Going earns a passport stamp.',
      }
  }
}
