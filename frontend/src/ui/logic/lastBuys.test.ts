import { expect, it } from 'vitest'
import type { GameState } from '../../net/protocol'
import { lastBuys } from './lastBuys'
import { holding, player, race, score, state } from './testState'

const shop = (id: string, cost: number, adds: number) => holding({ id, name: id, kind: 'business', ways: [{ cost, adds, risk: 0 }] })
const table = (holdings: ReturnType<typeof holding>[], cash: number, patch: Partial<GameState> = {}) => {
  const me = player({ ring: 'outer', cash, holdings })
  return lastBuys(state([me], { phase: 'roll', race: race(), closing: { left: 1 }, scores: [score('me', '', { pays: 170_000 })], ...patch }), me)
}

it('shows what cash can still do on a last turn, and what it brings', () => {
  const found = table([shop('Bakery', 90_000, 20_000), shop('Kiosk', 10_000, 2000), shop('Dock', 900_000, 90_000)], 100_000)
  expect(found?.buys.map(({ id, points }) => `${id} ${points}`)).toEqual(['Bakery 5', 'Kiosk 0'])
  expect(found?.best).toEqual({ names: ['Bakery'], cost: 90_000, points: 5 })
})

it('finds things that make a step only together, for the least money', () => {
  const found = table([shop('A', 40_000, 6000), shop('B', 30_000, 6000), shop('C', 50_000, 6000)], 100_000)
  expect(found?.buys.every(({ points }) => points === 0)).toBe(true)
  expect(found?.best).toMatchObject({ cost: 70_000, points: 5 })
})

it('promises nothing where nothing can be done', () => {
  expect(table([shop('A', 40_000, 6000)], 50_000)?.best).toBeNull()
  expect(table([], 9_000_000)).toEqual({ buys: [], best: null })
})

it('is only for a last turn, before the dice', () => {
  const holdings = [shop('A', 40_000, 60_000)]
  expect(table(holdings, 50_000, { closing: { left: 2 } })).toBeNull()
  expect(table(holdings, 50_000, { phase: 'card' })).toBeNull()
  expect(table(holdings, 50_000, { turnId: 'bea' })).toBeNull()
})
