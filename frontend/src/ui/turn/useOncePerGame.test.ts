import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { GameState, World } from '../../net/protocol'
import { useVerdictNews } from '../court/useVerdictNews'
import { heard, suit } from '../logic/testLife'
import { mount } from '../logic/testMount'
import { player, state } from '../logic/testState'
import { isFull } from '../logic/slips/full'
import { useTell } from './useTell'

const me = player({ ring: 'outer' })
const bea = player({ id: 'bea', name: 'Bea', ring: 'outer' })
const ended = (id: string) => suit({ id, phase: 'over', outcome: heard })
const world: World = { id: 'sea', title: 'The Narrow Sea', body: 'It is over.', phase: 'over', left: 0, dreamOff: 15, lines: [] }
type Now = { now: GameState }

beforeEach(() => {
  const kept = new Map<string, string>()
  vi.stubGlobal('sessionStorage', { getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, value: string) => kept.set(key, value) })
})
afterEach(() => vi.unstubAllGlobals())

/** Everything a turn goes through, with whatever stays on screen all the while. Gives what it said on the roll. */
function playTurn<Out>(screen: { render: (props: Now) => Out }, turnNo: number, patch: Partial<GameState>): Out {
  const at = (phase: GameState['phase']) => screen.render({ now: state([me, bea], { turnNo, turnId: turnNo % 2 ? 'bea' : 'me', phase, ...patch }) })
  const said = at('roll')
  at('card')
  at('roll') // as when a pause or a reload sends the state again
  at('card')
  return said
}

it('tells a verdict on one turn, though the layout stays from turn to turn', () => {
  const screen = mount(({ now }: Now) => useVerdictNews(now, me).map(({ id }) => id))
  const said = [9, 10, 11, 12, 13, 14].map((turnNo) => playTurn(screen, turnNo, { suits: [ended('w1')] }))
  expect(said).toEqual([[], ['w1'], [], [], [], []])
  expect(playTurn(screen, 16, { suits: [ended('w1'), ended('w2')] })).toEqual(['w2'])
  expect(playTurn(screen, 18, { suits: [ended('w1'), ended('w2')] })).toEqual([])
})

it('tells it again in a rematch, where cases are numbered afresh', () => {
  const screen = mount(({ now }: Now) => useVerdictNews(now, me).map(({ id }) => id))
  expect(playTurn(screen, 10, { suits: [ended('w1')] })).toEqual(['w1'])
  playTurn(screen, 2, {})
  expect(playTurn(screen, 12, { suits: [ended('w1')] })).toEqual(['w1'])
})

it('makes room for a verdict or the news of the world on one turn only', () => {
  for (const patch of [{ suits: [ended('w1')] }, { world }]) {
    const screen = mount(({ now }: Now) => isFull({ state: now, me, mine: null }, useTell(now, me, null)))
    expect([10, 12, 14].map((turnNo) => playTurn(screen, turnNo, patch))).toEqual([true, false, false])
    screen.unmount()
  }
})
