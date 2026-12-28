import { expect, test } from 'vitest'
import { offerCopy } from './cardCopy'
import { card, player } from './testState'

const gift = card({ kind: 'giving', cost: 200, gift: 250 })

test('says what giving does before anybody has to choose', () => {
  const { accept, decline, reward } = offerCopy(gift, player())
  expect([accept, decline]).toEqual(['Give £200', 'Not now'])
  expect(reward).toMatch(/one or two dice next turn, and you get a passport stamp\. .*Once you have your dream, .*one answer that goes badly wrong/)
  expect(reward).not.toMatch(/bank loan|already/)
})

test('says what has been given already, and offers no second stamp', () => {
  const again = player({ ring: 'outer', goodwill: 2, stamps: [{ name: 'Founded a good cause' }] })
  const { reward } = offerCopy(gift, again)
  expect(reward).toMatch(/one to three dice next turn\. .*You have 2 gifts/)
  expect(reward).not.toMatch(/stamp/)
})

test('lets somebody who owes the bank off lightly', () => {
  const owing = player({ loans: [{ id: 'bank', name: 'Bank loan', balance: 4000, payment: 400 }] })
  expect(offerCopy(gift, owing).reward).toMatch(/Clearing what you have borrowed first is a perfectly good answer\.$/)
})
