import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, expect, it, vi } from 'vitest'
import type { GameState, World } from '../../net/protocol'
import { player, state } from '../logic/testState'
import { useWorldNews } from '../world/useWorldNews'
import { useCrowded } from './useCrowded'

const me = player({ ring: 'outer' })
const world = (phase: World['phase']): World => ({ id: 'sea', title: 'The Narrow Sea', body: 'It is open. All is well.', phase, left: 0, dreamOff: 15, lines: [] })
const Probe = ({ now }: { now: GameState }) => <>{`${useCrowded(now, me)} ${useWorldNews(now, me)?.phase ?? 'nothing'}`}</>
const look = (patch: Partial<GameState>) => renderToStaticMarkup(<Probe now={state([me], { phase: 'roll', turnNo: 9, ...patch })} />)

afterEach(() => vi.unstubAllGlobals())

it('makes room for the event that touches everybody, at its end as at its beginning', () => {
  for (const phase of ['coming', 'on', 'over'] as const) expect(look({ world: world(phase) })).toBe(`true ${phase}`)
  expect(look({})).toBe('false nothing')
  expect(look({ world: world('over'), turnId: 'bea' })).toBe('false nothing')
  expect(look({ world: world('over'), phase: 'card' })).toBe('false nothing')
})

it('says it on one turn and not the next', () => {
  vi.stubGlobal('sessionStorage', { getItem: (key: string) => (key === 'tgw-world-over' ? '{"code":"ABCD","turnNo":9}' : null), setItem: () => {} })
  expect(look({ world: world('over') })).toBe('true over')
  expect(look({ world: world('over'), turnNo: 11 })).toBe('false nothing')
})
