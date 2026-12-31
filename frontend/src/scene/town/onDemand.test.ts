import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { GameState } from '../../net/protocol'
import { useGame } from '../../net/store'
import { useBoard } from '../store'
import { coach, useGuide, visitTown } from './guide'
import { boardTowns, type Shown } from './handle'
import { takeWishes, whenWanted } from './onDemand'

const [start, flat] = [{ id: 'a', kind: 'property', plot: 0 }, { id: 'h', kind: 'property', plot: 14 }]
const table = (mine: object[], theirs: object[] = []) => useGame.setState({ myId: 'me', state: { players: [{ id: 'me', holdings: mine }, { id: 'bea', holdings: theirs }] } as unknown as GameState })
let stops: (() => void)[]
beforeEach(() => {
  vi.useFakeTimers({ now: 0 })
  stops = []
  table([start])
  return () => {
    for (const stop of stops) stop()
    boardTowns.clear()
    coach.current = null
    useGuide.setState(useGuide.getInitialState(), true)
    useBoard.setState({ wide: false })
    useGame.setState({ state: null, myId: null })
    vi.useRealTimers()
  }
})

describe('in a window that does not show the towns, they are begun', () => {
  it.each<[string, () => unknown]>([
    ['with the first wide view', () => useBoard.setState({ wide: true })],
    ['with the first visit', () => visitTown('bea')],
    ['when one is asked for finely', () => boardTowns.askNear('bea')],
    ['when the player comes to own another building', () => table([start, flat])],
  ])('%s, once', (_, want) => {
    const begin = vi.fn()
    stops = [takeWishes(), whenWanted(begin)]
    table([start, { id: 's', kind: 'shares' }], [flat])
    expect(begin).not.toHaveBeenCalled()
    want()
    want()
    expect(begin).toHaveBeenCalledOnce()
  })
  it('and the way to the first building is offered', () => {
    stops = [whenWanted(vi.fn())]
    table([start, flat])
    expect(useGuide.getState().missed).toEqual({ playerId: 'me', block: 2 })
  })
})

describe('somebody who asks before there are towns', () => {
  const stand = (id: string) => boardTowns.show(id, {} as Shown)
  it('is taken there as soon as theirs stands, and once', () => {
    stops = [takeWishes()]
    expect(useGuide.getState().toCome).toBe(true)
    expect(visitTown('me', 4)).toBe(true)
    stand('bea')
    const go = vi.fn(() => true)
    coach.current = { go, home: vi.fn() }
    vi.advanceTimersByTime(1000)
    expect(go).not.toHaveBeenCalled()
    stand('me')
    useGuide.setState({ open: true })
    vi.advanceTimersByTime(1000)
    expect(go.mock.calls).toEqual([['me', 4]])
    expect(useGuide.getState()).toMatchObject({ wish: null, toCome: false })
  })
  it('may ask again if it never comes, and nothing is left when the game is left', () => {
    const stop = takeWishes()
    visitTown('me')
    vi.advanceTimersByTime(31_000)
    expect(useGuide.getState()).toMatchObject({ wish: null, toCome: true })
    expect(visitTown('me')).toBe(true)
    stop()
    expect(useGuide.getState()).toMatchObject({ wish: null, toCome: false })
    expect(vi.getTimerCount()).toBe(0)
    expect(visitTown('me')).toBe(false)
  })
})
