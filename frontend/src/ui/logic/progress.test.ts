import { expect, test } from 'vitest'
import { coverageAfter } from './coverage'
import { diceChoices } from './dice'
import { rollHint } from './hints'
import { hasEscaped, raceOf } from './progress'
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

test('the race bar follows a player from The Grind to their dream and beyond', () => {
  const [grinding, saving] = [player(passive(250)), player({ ring: 'outer', cash: 3_500_000 })]
  const table = state([grinding, saving])
  expect(raceOf(table, grinding)).toEqual({ value: 0.25, label: 'Expenses covered by passive income' })
  expect(raceOf(table, saving)).toEqual({ value: 0.5, label: 'Dream price in cash' })
  const known = player({ ring: 'outer', dreamTurn: 1, fame: { reputation: 60 } as NonNullable<ReturnType<typeof player>['fame']> })
  expect(raceOf(table, known)).toEqual({ value: 0.6, label: 'Reputation' })
})
