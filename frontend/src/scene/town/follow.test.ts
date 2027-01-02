import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { GameState, Happening } from '../../net/protocol'
import { useGame } from '../../net/store'
import { follow } from './Follow'
import { flat, table, told } from './stories'

const page = Object.assign(new EventTarget(), { hidden: false })
const news = vi.fn()
const clear = vi.fn()
let following: ReturnType<typeof follow>

const show = (state: GameState | null, happened: Happening[] = [], status: 'open' | 'reconnecting' = 'open') => useGame.setState({ state, happened, status, myId: 'me' })
const before = () => table({ me: [], bea: [] })
const bought = () => table({ me: [flat('a', 0)], bea: [] })
const NEWS = [told('deal-bought', 'me', flat('a', 0))]

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('document', page)
  following = follow({ news, clear }, () => true)
})
afterEach(() => {
  following.stop()
  useGame.setState({ state: null, happened: [], status: 'idle', myId: null })
  page.hidden = false
  vi.clearAllMocks()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

it('tells what has happened, once', () => {
  show(before())
  show(bought(), NEWS)
  show(useGame.getState().state, NEWS)
  expect(news).toHaveBeenCalledOnce()
  expect(news.mock.calls[0][0]).toMatchObject([{ playerId: 'me', first: true }])
})

it('tells nothing to a page that arrives late, comes back, or was not looked at', () => {
  show(bought(), NEWS)
  show(before(), [], 'reconnecting')
  show(bought(), NEWS)
  page.hidden = true
  page.dispatchEvent(new Event('visibilitychange'))
  show(before())
  show(bought(), NEWS)
  page.hidden = false
  page.dispatchEvent(new Event('visibilitychange'))
  show(before()) // what was held back while they were away comes in a burst
  show(bought(), NEWS)
  expect(news).not.toHaveBeenCalled()
  vi.advanceTimersByTime(1001)
  show(before())
  show(bought(), NEWS)
  expect(news).toHaveBeenCalledOnce()
})

it('remembers what was bought while nobody was looking', () => {
  show(before())
  page.hidden = true
  page.dispatchEvent(new Event('visibilitychange'))
  show(bought(), NEWS)
  show(before(), [told('sold', 'me', flat('a', 0))])
  page.hidden = false
  page.dispatchEvent(new Event('visibilitychange'))
  vi.advanceTimersByTime(1001)
  show(before())
  show(bought(), NEWS)
  expect(news.mock.calls.at(-1)![0]).toMatchObject([{ playerId: 'me', first: false }])
})

it('stops whatever is going on for another game, or when it ends', () => {
  show(before())
  clear.mockClear()
  show({ ...before(), phase: 'over' })
  expect(clear).toHaveBeenCalledOnce()
  show({ ...before(), code: 'WXYZ' })
  expect(clear).toHaveBeenCalledTimes(2)
})

it('knows from the throw itself that a piece is on its way, before the board has said so', () => {
  show(before())
  expect(following.movingUntil()).toBe(0)
  show({ ...before(), lastRoll: { seq: 5, playerId: 'bea', dice: [3], ring: 'inner', from: 0, to: 3 } })
  expect(following.movingUntil()).toBeGreaterThan(performance.now() + 500)
})
