import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { GameState } from '../../net/protocol'
import { useGame } from '../../net/store'
import { director } from '../camera/director'
import { hasCome, lookAt, lookWide, recentre, showable, useBoard } from '../store'
import { coach, giveUp, useGuide, visitTown } from './guide'
import { boardTowns, type Shown } from './handle'
import { takeWishes, whenWanted } from './onDemand'

const [start, flat] = [{ id: 'a', kind: 'property', plot: 0 }, { id: 'h', kind: 'property', plot: 14 }]
const table = (mine: object[], theirs: object[] = []) => useGame.setState({ status: 'open', myId: 'me', state: { players: [{ id: 'me', holdings: mine }, { id: 'bea', holdings: theirs }] } as unknown as GameState })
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
    useGame.setState({ status: 'idle', state: null, myId: null })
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
  it.each<[string, () => void]>([['the whole bay', () => lookWide(true)], ['the board', recentre], ['the house', () => lookAt('house')], ['a dream that is still coming', () => lookAt('lake-cabin')]])('is not taken there any more once they have asked for %s', (_, ask) => {
    showable.current = () => false
    stops = [takeWishes(), () => { recentre(); showable.current = null }]
    visitTown('me')
    ask()
    const go = vi.fn(() => true)
    coach.current = { go, home: vi.fn() }
    stand('me')
    vi.advanceTimersByTime(31_000)
    expect(go).not.toHaveBeenCalled()
    expect(useGuide.getState()).toMatchObject({ wish: null, failed: null })
  })
  it('no longer waits for a dream', () => {
    showable.current = () => false
    stops = [takeWishes(), () => { showable.current = null }]
    lookAt('lake-cabin')
    visitTown('me')
    expect(useBoard.getState().coming).toBeNull()
    hasCome()
    expect(director.visit).toBeNull()
  })
  it('is told that it did not come, and is taken to the same place if they try again', () => {
    stops = [takeWishes()]
    visitTown('bea', 2)
    vi.advanceTimersByTime(31_000)
    const { failed, asks } = useGuide.getState()
    expect(failed).toEqual({ playerId: 'bea', block: 2 })
    expect(visitTown(failed!.playerId, failed!.block)).toBe(true)
    expect(useGuide.getState()).toMatchObject({ wish: failed, failed: null, asks: asks + 1 })
    giveUp() // at once, when it could not be fetched
    expect(useGuide.getState()).toMatchObject({ wish: null, failed })
    useGuide.setState({ open: true })
    expect(useGuide.getState().failed).toBeNull()
  })
  it('is not told of a failure that they did not wait for', () => {
    stops = [takeWishes()]
    giveUp()
    expect(useGuide.getState().failed).toBeNull()
  })
  it('cannot ask while the connection is lost', () => {
    stops = [takeWishes()]
    useGame.setState({ status: 'reconnecting' })
    expect([visitTown('me'), useGuide.getState().wish]).toEqual([false, null])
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
