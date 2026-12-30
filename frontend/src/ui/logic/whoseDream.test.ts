import { expect, it } from 'vitest'
import type { GameState } from '../../net/protocol'
import { player, state } from './testState'
import { whoseDream } from './whoseDream'

const at = (pos: number, people: Parameters<typeof state>[0]) => {
  const outer = [{ kind: 'dream', label: 'Starbonne', dreamId: 'starbonne' }, { kind: 'payday', label: 'Payday' }] as unknown as GameState['outer']
  return state(people.map((p, i) => (i === 0 ? { ...p, pos } : p)), { outer, turnId: people[0].id })
}

it('names whoever chose a dream, says when it is theirs already, and when nobody did', () => {
  const me = player({ ring: 'outer', dreamId: 'aqualot' })
  const bea = player({ id: 'bea', name: 'Bea', dreamId: 'starbonne' })
  expect(whoseDream(at(0, [me, bea]), 'me')).toBe('This is Starbonne. It is the dream of Bea.')
  expect(whoseDream(at(0, [me, { ...bea, dreamTurn: 3 }]), 'me')).toBe('This is Starbonne. It belongs to Bea.')
  expect(whoseDream(at(0, [bea, me].map((p) => ({ ...p, ring: 'outer' as const }))), 'me')).toBe('This is Starbonne. It is the dream of Bea.')
  expect(whoseDream(at(0, [me]), 'me')).toContain("nobody's dream")
  expect(whoseDream(at(1, [me, bea]), 'me')).toBeNull()
})

it('speaks to whoever is reading when the dream is theirs', () => {
  const bea = player({ id: 'bea', name: 'Bea', ring: 'outer', dreamId: 'aqualot' })
  const me = player({ ring: 'outer', dreamId: 'starbonne' })
  const ada = { ...me, id: 'ada', name: 'Ada' }
  const cleo = { ...me, id: 'cleo', name: 'Cleo' }
  expect(whoseDream(at(0, [bea, me]), 'me')).toBe('This is Starbonne. It is your dream.')
  expect(whoseDream(at(0, [bea, ada, me, cleo]), 'me')).toBe('This is Starbonne. It is your dream, shared with Ada and Cleo.')
  expect(whoseDream(at(0, [bea, { ...me, dreamTurn: 3 }]), 'me')).toBe('This is Starbonne. It belongs to you.')
})
