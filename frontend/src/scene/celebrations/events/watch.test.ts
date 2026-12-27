import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { card, game, player } from '../../../audio/director/fixtures'
import type { GameState } from '../../../net/protocol'
import { useGame } from '../../../net/store'
import { useBoard } from '../../store'
import { host } from '../celebrate'
import type { Celebration } from '../celebration'
import { watch } from './watch'

const page = Object.assign(new EventTarget(), { hidden: false })
const play = vi.fn<(celebration: Celebration) => void>()
const clear = vi.fn()
const show = (state: GameState | null, status: 'open' | 'reconnecting' = 'open') => useGame.setState({ state, status, myId: 'me' })
const billed = (code = 'ABCD') => game({ code, phase: 'card', card: card({ cost: 100 }) })
const kinds = () => play.mock.calls.map(([{ kind }]) => kind)
let stop: () => void

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('document', page)
  host.current = { play, clear }
  stop = watch()
})
afterEach(() => {
  stop()
  host.current = null
  useGame.setState({ state: null, status: 'idle', myId: null })
  useBoard.setState({ moving: [] })
  page.hidden = false
  vi.clearAllMocks()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

it('celebrates a live step once, however often the same state comes round', () => {
  show(game())
  show(billed())
  show(billed())
  vi.runAllTimers()
  expect(kinds()).toEqual(['setback'])
})

it('stays quiet on joining a game in progress, and on coming back to one', () => {
  show(billed())
  show(game(), 'reconnecting')
  show(billed(), 'open')
  vi.runAllTimers()
  expect(kinds()).toEqual([])
})

it('catches up in silence after the tab was hidden', () => {
  show(game())
  page.hidden = true
  show(billed())
  page.hidden = false
  page.dispatchEvent(new Event('visibilitychange'))
  vi.runAllTimers()
  expect(kinds()).toEqual([])
})

it('waits for the dice and the piece, and for a slow device to finish moving it', () => {
  show(game())
  show(game({ phase: 'card', card: card({ cost: 100 }), players: [player('me', { pos: 7 })], lastRoll: { seq: 1, playerId: 'me', dice: [4], ring: 'inner', from: 3, to: 7 } }))
  useBoard.setState({ moving: ['me'] })
  vi.advanceTimersByTime(2000)
  expect(kinds()).toEqual([])
  vi.advanceTimersByTime(3000)
  expect(kinds()).toEqual([])
  useBoard.setState({ moving: [] })
  expect(kinds()).toEqual(['setback'])
})

it('sets the ribbon off with the piece rather than after it', () => {
  show(game())
  show(game({ players: [player('me', { ring: 'outer' }), player('bea')] }))
  useBoard.setState({ moving: ['me'] })
  vi.advanceTimersByTime(20)
  expect(kinds()).toEqual(['escape'])
})

it('puts everything out for another game or a rematch', () => {
  show(game({ phase: 'over' }))
  clear.mockClear()
  show(game({ phase: 'lobby' }))
  expect(clear).toHaveBeenCalledOnce()
  show(game({ code: 'WXYZ' }))
  expect(clear).toHaveBeenCalledTimes(2)
})
