import { expect, test } from 'vitest'
import type { Credit } from '../../net/protocol'
import { askingCost, bandOf, bankAdvice, creditNews, creditWorth, nextBand, recentMarks } from './credit'
import { borrowLimit, monthlyPayment } from './loans'
import { player, state } from './testState'

const credit = (patch: Partial<Credit> = {}): Credit => ({ score: 500, saved: 0, proven: true, cooling: 0, marks: [], ...patch })
const rated = (score: number) => player({ credit: credit({ score }) })
const bank = { id: 'bank', name: 'Bank loan', balance: 6000, payment: 600 }

test('a better score makes every thousand cheaper, and stretches further', () => {
  expect([240, 299, 300, 419, 420, 599, 600, 759, 760, 999].map((score) => monthlyPayment(rated(score), 1000)))
    .toEqual([140, 140, 120, 120, 100, 100, 80, 80, 60, 60])
  expect(borrowLimit(rated(500))).toBe(8000)
  expect(borrowLimit(rated(760))).toBe(12_000)
  expect(borrowLimit(rated(250))).toBe(7000)
  expect(monthlyPayment(player(), 3000)).toBe(300) // from a server that has never heard of scores
})

test('always shows the way up', () => {
  expect(nextBand(rated(570))).toBe('30 more points would make it Good, and save £20 a month on each £1,000.')
  expect(nextBand(rated(390))).toMatch(/^30 more points would make it Fair.* 2 paydays without being forced to borrow will do it\.$/)
  expect(nextBand(rated(290))).toMatch(/One payday/)
  expect(nextBand(rated(900))).toMatch(/no better price/)
  expect(bandOf(0).name).toBe('Poor')
})

test('says what the score has been worth', () => {
  expect(creditWorth(player({ credit: credit() }))).toBeNull()
  expect(creditWorth(player({ credit: credit({ saved: 240 }) }))).toMatch(/saved you £240/)
  expect(creditWorth(player({ credit: credit({ saved: -90 }) }))).toMatch(/cost you £90/)
})

test('explains why never having borrowed is no recommendation', () => {
  const unknown = credit({ proven: false })
  expect(bankAdvice(player({ credit: unknown }))).toMatch(/little to go on.*599/)
  expect(bankAdvice(player({ credit: unknown, loans: [bank] }))).toMatch(/first loan/)
  expect(bankAdvice(player({ credit: credit() }))).toBeNull()
})

test('warns about asking again too soon', () => {
  expect(askingCost(rated(500))).toMatch(/a little/)
  expect(askingCost(player({ credit: credit({ cooling: 3 }) }))).toMatch(/in the next 3 turns/)
  expect(askingCost(player({ credit: credit({ cooling: 1 }) }))).toMatch(/this turn/)
})

test('brings news only when it matters, with the reason and the price of it', () => {
  const news = (score: number, marks: Credit['marks']) => {
    const me = player({ loans: [bank], credit: credit({ score, marks }) })
    return creditNews(me, state([me], { turnNo: 9 }))
  }
  const forced = { turn: 9, change: -40, why: 'You had to borrow.' }
  expect(news(520, [{ turn: 9, change: 20, why: 'Paid.' }])).toBeNull()
  expect(news(460, [{ ...forced, turn: 5 }])).toBeNull()
  expect(news(460, [forced])).toBe('Your credit score is down 40 to 460. You had to borrow.')
  expect(news(400, [forced])).toBe(
    'Your credit score is down 40 to 400. You had to borrow. That makes it Shaky: the bank now charges you £120 a month for each £1,000, so your loan costs £120 a month more.',
  )
  expect(news(605, [{ turn: 9, change: 20, why: 'Paid.' }, { turn: 9, change: -10, why: 'Asked.' }])).toMatch(/up 10 to 605\. Paid\..* £120 a month less\.$/)
})

test('says a repeated habit once', () => {
  const marks = [{ turn: 1, change: -10, why: 'You asked.' }, { turn: 3, change: 8, why: 'You paid.' }, { turn: 5, change: 8, why: 'You paid.' }]
  expect(recentMarks(credit({ marks })).map(({ why, change }) => [why, change])).toEqual([['You paid, 2 times running', 16], ['You asked', -10]])
  const [mark] = recentMarks(credit({ marks: [{ turn: 1, change: 20, why: 'You cleared a loan. One less thing to fret about. Well done.' }] }))
  expect(mark).toMatchObject({ why: 'You cleared a loan', more: 'One less thing to fret about. Well done.' })
})
