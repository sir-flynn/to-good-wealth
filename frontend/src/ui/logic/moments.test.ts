import { expect, it } from 'vitest'
import type { Moment } from '../../net/protocol'
import { madeWords, momentWords } from './moments'

it('tells every kind of moment in words of its own', () => {
  const told: [Moment, string][] = [
    [{ kind: 'out', round: 4 }, 'Left The Grind'],
    [{ kind: 'dream', round: 4, what: 'Starbonne' }, 'Bought Starbonne'],
    [{ kind: 'back', round: 4, what: 'case' }, 'Came back from losing in court'],
    [{ kind: 'flag', round: 4 }, 'Reached the flag before anybody else'],
    [{ kind: 'climbed', round: 4, amount: 20, from: 3 }, 'Was third, 20 points behind, and did not give up'],
    [{ kind: 'court', round: 4, amount: 5000, what: 'Bea' }, 'Won in court against Bea, £5,000'],
    [{ kind: 'deal', round: 4, amount: 1_200_000, what: 'a hotel' }, 'Bought a hotel for £1.2m'],
    [{ kind: 'floated', round: 4, what: 'Wobbly Shelf Co' }, 'Took Wobbly Shelf Co to the stock market'],
    [{ kind: 'payday', round: 4, amount: 740_000 }, 'Best payday: £740k'],
  ]
  for (const [moment, words] of told) expect(momentWords(moment)).toBe(words)
})

it('speaks to whoever is reading about themselves', () => {
  expect(madeWords('dream', true)).toBe('Your dream did most for you.')
  expect(madeWords('kept', true)).toBe('What you run did most for you.')
  expect(madeWords('kept', false)).toBe('What they run did most for them.')
})
