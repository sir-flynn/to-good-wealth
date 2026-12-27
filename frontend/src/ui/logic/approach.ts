import { money } from '../../net/money'
import type { Approach, Card, ClueKey } from '../../net/protocol'
import type { Fact } from '../common/FactList'
import { plural } from './words'

const CLUES: Record<ClueKey, { label: string; explain: string }> = {
  promise: { label: 'They say you get back', explain: 'A return is what comes back to you, including what you put in. Bigger returns come with bigger risks, so be wary of anybody who says there are none.' },
  contact: { label: 'How you heard', explain: 'Scams usually come to you. So do some honest firms, so this is a reason to look closer and not an answer.' },
  deadline: { label: 'Decide by', explain: 'Hurry leaves no time to think. Some deadlines are real, but an honest firm seldom minds you checking.' },
  payment: { label: 'How you pay', explain: 'Cards and transfers to a named firm leave a trail. Be wary of odd ways to pay, or a fee before you can have your own money.' },
  secrecy: { label: 'Who you may tell', explain: 'Another pair of eyes is the cheapest check there is. Ask yourself why somebody would rather you did not have one.' },
}

/** What anybody could notice about the offer. It does not say which are warning signs: that is for the player to judge. */
export const clueFacts = ({ pays, clues }: Approach): Fact[] =>
  clues.map(({ key, text }) => ({ ...CLUES[key], value: key === 'promise' ? `${money(pays)}, ${text}` : text }))

export const CHECK_EXPLAINED = 'Somebody looks the firm up on the official register and asks around. They are right about nine times in ten.'

/** What the player's choice was worth, now that everyone knows what the offer was. Watchers are told by name. */
export function verdict(card: Card, watching?: string): string | null {
  const reveal = card.approach?.reveal
  if (!reveal) return null
  const who = watching ?? 'You'
  const cost = card.cost ?? 0
  const change = reveal.back - cost
  if (card.taken) {
    if (reveal.kind === 'scam') return `${who} put in ${money(cost)} and lost it.`
    return `${who} put in ${money(cost)} and got ${money(reveal.back)} back, ${money(Math.abs(change))} ${change < 0 ? 'less' : 'more'}.`
  }
  if (reveal.kind === 'scam') return `${who} turned it down and kept ${money(cost)} that would have gone for good.`
  return change < 0
    ? `${who} turned it down. Saying yes would have lost ${money(-change)}.`
    : `${who} turned it down. Saying yes would have made ${money(change)}.`
}

/** What to take away from it. Being caught out is never the player's fault. */
export function lesson({ taken, approach }: Card): string {
  const reveal = approach?.reveal
  if (!reveal) return ''
  const signs = reveal.signs.length
  const warned = approach.check?.clean === false
  if (reveal.kind === 'scam') {
    if (taken) return 'People do this for a living and are very good at it. It catches careful, clever people every day, and telling somebody helps the next person.'
    if (warned && signs === 0) return 'There was nothing odd to see, but the check caught it. That is what you paid for.'
    return signs === 0 ? 'There was nothing odd to see. Some scams are that polished.' : 'Taking a moment to look is most of the work.'
  }
  if (reveal.kind === 'flop') return 'Losing money is not the same as being cheated. An honest firm can still have a bad year.'
  if (warned) {
    return taken
      ? 'The check warned you off, and this time it was wrong. Next time it may well be right.'
      : 'The check warned you off, so saying no was reasonable. Checks are sometimes wrong.'
  }
  if (taken) return signs === 0 ? 'Nothing about it looked odd, and nothing was.' : 'Some honest offers look odd. That is why a check is worth having.'
  return signs === 0 ? 'Nothing about it looked odd. Saying no to everything has a price too.' : `With ${plural(signs, 'warning sign')}, being careful was reasonable. It costs a little now and then.`
}

/** What the check cost, and whether it told the truth. */
export function checkVerdict({ approach }: Card): string | null {
  if (!approach?.check || !approach.reveal) return null
  return `The check cost ${money(approach.fee)}. ${approach.reveal.misled ?? 'It was right.'}`
}
