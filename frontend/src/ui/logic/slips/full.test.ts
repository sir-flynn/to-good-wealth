import { afterEach, expect, it, vi } from 'vitest'
import type { GameState, Mine, World } from '../../../net/protocol'
import { player, state } from '../testState'
import { isFull } from './full'
import { piecesOf } from './homes'

const me = player({ ring: 'outer' })
const world = (phase: World['phase']): World => ({ id: 'sea', title: 'The Narrow Sea', body: 'It is open. All is well.', phase, left: 0, dreamOff: 15, lines: [] })
const look = (patch: Partial<GameState>, mine: Mine | null = null) => {
  const now = state([me], { phase: 'roll', turnNo: 9, ...patch })
  const pieces = piecesOf(now, me, mine)
  return [isFull({ state: now, me, mine }, pieces), pieces.some(({ name }) => name === 'world')]
}

afterEach(() => vi.unstubAllGlobals())

it('makes room for the event that touches everybody, at its end as at its beginning', () => {
  for (const phase of ['coming', 'on', 'over'] as const) expect(look({ world: world(phase) })).toEqual([true, true])
  expect(look({})).toEqual([false, false])
  expect(look({ world: world('over'), turnId: 'bea' })[0]).toBe(false)
  expect(look({ world: world('over'), phase: 'card' })[0]).toBe(false)
})

it('says it on one turn and not the next', () => {
  vi.stubGlobal('sessionStorage', { getItem: (key: string) => (key === 'tgw-world-over' ? '{"code":"ABCD","turnNo":9}' : null), setItem: () => {} })
  expect(look({ world: world('over') })).toEqual([true, true])
  expect(look({ world: world('over'), turnNo: 11 })).toEqual([false, false])
})

it('makes room for what only this player is asked', () => {
  expect(look({}, { hidden: { asking: true } } as unknown as Mine)[0]).toBe(true)
  expect(look({}, { honours: { letter: {} } } as unknown as Mine)[0]).toBe(true)
})
