import { expect, test } from 'vitest'
import { coverageAfter } from './coverage'
import { diceChoices } from './dice'
import { rollHint } from './hints'
import { cashProgress, dreamOf, grindProgress, hasEscaped } from './progress'
import { standings } from './standings'
import { player, stamps, state } from './testState'

const passive = (amount: number) => ({ finances: { passive: amount, income: 0, expenses: 1000, cashflow: 0 } })

test('escaping needs more than the expenses, not the same', () => {
  expect(hasEscaped(player(passive(1000)))).toBe(false)
  expect(hasEscaped(player(passive(1001)))).toBe(true)
  expect(coverageAfter(player(passive(500)), 500)).toEqual({ now: 50, after: 99 })
  expect(coverageAfter(player(passive(500)), 501)).toEqual({ now: 50, after: 100 })
})

test('allows the dice the server allows', () => {
  expect(diceChoices(player())).toEqual([1])
  expect(diceChoices(player({ boostTurns: 1 })).sort()).toEqual([1, 2])
  expect(diceChoices(player({ ring: 'outer' }))).toEqual([2])
  expect(diceChoices(player({ ring: 'outer', boostTurns: 1 })).sort()).toEqual([1, 2, 3])
})

test('says what is still needed', () => {
  expect(rollHint(player(passive(400)), state([]))).toContain('£601')
  expect(rollHint(player({ ring: 'outer', cash: 6_000_000, stamps: stamps(7) }), state([]))).toContain('£1,000,000 more and 1 more stamp')
  expect(rollHint(player({ ring: 'outer', cash: 7_000_000, stamps: stamps(8) }), state([]))).toBe('Roll to move. The lit space on the board is where you buy your dream.')
})

test('ranks the winner, then The Good Life, then The Grind', () => {
  const players = [
    player({ id: 'far', ...passive(900) }),
    player({ id: 'grind', cash: 9_000_000, ...passive(100) }),
    player({ id: 'out', ring: 'outer', cash: 10 }),
    player({ id: 'won', ring: 'outer', cash: 0 }),
  ]
  expect(standings(state(players, { winnerId: 'won' })).map((p) => p.id)).toEqual(['won', 'out', 'far', 'grind'])
})

test('knows how far along a player is, in The Grind and towards their dream', () => {
  const [grinding, saving] = [player(passive(250)), player({ ring: 'outer', cash: 3_500_000 })]
  expect(grindProgress(grinding)).toBe(0.25)
  expect(cashProgress(saving, dreamOf(state([saving]), saving)!)).toBe(0.5)
})
