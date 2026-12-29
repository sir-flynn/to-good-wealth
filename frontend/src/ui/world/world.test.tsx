import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import type { GameState, Player, World } from '../../net/protocol'
import { LastDayNews } from '../over/LastDayNews'
import { headlineOf, worldClock, worldEffect } from '../logic/world'
import { dream, player, state } from '../logic/testState'
import { WorldLine } from './WorldLine'
import { WorldNews } from './WorldNews'

vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

const words = (node: ReactNode) => renderToStaticMarkup(node).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
const world = (patch: Partial<World> = {}): World => ({ id: 'sea', title: 'The Narrow Sea', body: 'The Narrow Sea is shut. Everything costs more.', phase: 'on', left: 3, dreamOff: 15, lines: [], ...patch })
const news = (event: World, me: Player, owned = false) => {
  const now = state([me], { world: event })
  if (owned) now.outer[0].ownerId = me.id
  return words(<WorldNews state={now} me={me} world={event} />)
}

it('says when it comes, how long it stays and nothing once it is over', () => {
  expect([['coming', 2], ['coming', 1], ['on', 3], ['on', 1], ['over', 0]].map(([phase, left]) => worldClock(world({ phase, left } as Partial<World>), state([]))))
    .toEqual(['Arrives in 2 rounds', 'Arrives next round', '3 rounds left', 'Last round of it', null])
  expect(words(<WorldLine state={state([player()], { world: world() })} open={() => {}} />)).toBe('The Narrow Sea 3 rounds left')
  expect(words(<WorldLine state={state([player()], { world: world({ phase: 'over', left: 0 }) })} open={() => {}} />)).toBe('')
  expect(words(<WorldLine state={state([player()])} open={() => {}} />)).toBe('')
})

it('promises nothing that the game will not last long enough to see', () => {
  const closing = { least: 2, most: 2, firstId: 'me' } as GameState['closing']
  const late = world({ phase: 'coming', left: 2 })
  const now = state([player({ ring: 'outer' })], { closing, world: late })
  expect(worldClock(late, now)).toBeNull()
  expect(worldEffect(late, now, now.players[0])).toBe('The game ends before it arrives.')
  expect(words(<WorldLine state={now} open={() => {}} />)).toBe('')
  expect(worldClock(world({ phase: 'coming', left: 1 }), now)).toBe('Arrives next round')
  expect(worldClock(late, { ...now, closing: { ...closing!, least: 3, most: 3 } })).toBe('Arrives in 2 rounds')
})

it('has a headline', () => {
  expect(headlineOf(world())).toEqual(['The Narrow Sea is shut.', ' Everything costs more.'])
  expect(headlineOf(world({ body: 'It is shut.' }))).toEqual(['It is shut.', ''])
})

it('tells each player what it means for them', () => {
  const outside = player({ ring: 'outer' })
  const coming = world({ phase: 'coming', left: 2 })
  expect(news(coming, player())).toContain('one bill of 5% of your salary')
  expect(news(coming, outside)).toContain('takes nothing from anybody who owns no hotels')
  expect(news(coming, outside, true)).toContain('each payday is 5% smaller for each hotel you own')
  const paid = world({ lines: [{ playerId: 'me', cost: 100, why: 'the Narrow Sea is shut to everybody', ready: 'you once fixed your rate' }] })
  expect(news(paid, player())).toContain('It has cost you £100, because the Narrow Sea is shut to everybody. It would have been double, but you once fixed your rate.')
})

it('says what waiting for a dream has saved, only to somebody who can still buy it', () => {
  const me = player({ ring: 'outer' })
  const now = state([me], { world: world(), dreams: [{ ...dream, now: 5_950_000 }] })
  expect(words(<WorldNews state={now} me={me} world={world()} />)).toContain('Starbonne costs £5,950,000 until the end, down from £7,000,000.')
  expect(words(<WorldNews state={now} me={player()} world={world()} />)).not.toContain('Starbonne')
})

it('says on the final screen what came out as the game ended', () => {
  const fame = { reputation: 29, style: 'builder' as const, name: '', about: '', why: '', since: 1, past: [], news: { text: 'It has rained.', change: -9, about: 'A map', last: true } }
  const seats = [player({ fame, dreamTurn: 1 }), player({ id: 'bea', name: 'Bea', dreamTurn: 1, fame: { ...fame, news: { ...fame.news, last: undefined } } })]
  expect(words(<LastDayNews state={state(seats)} myId="me" />)).toBe('On the last day, “A map” came back for you. It has rained. Reputation -9.')
  expect(words(<LastDayNews state={state(seats)} myId="bea" />)).toContain('came back for Marlowe.')
})
