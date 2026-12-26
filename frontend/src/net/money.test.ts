import { expect, test } from 'vitest'
import { money, shortMoney } from './money'

test.each([
  [12_400, '£12,400'],
  [-300, '-£300'],
  [0, '£0'],
  [-0.4, '£0'],
  [2_500_000, '£2,500,000'],
])('money(%d) is %s', (amount, text) => expect(money(amount)).toBe(text))

test.each([
  [1_200_000, '£1.2m'],
  [340_000, '£340k'],
  [-12_400, '-£12.4k'],
  [999_950, '£1m'],
  [950, '£950'],
])('shortMoney(%d) is %s', (amount, text) => expect(shortMoney(amount)).toBe(text))
