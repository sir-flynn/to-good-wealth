import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { Follower } from '../audio/director/follow'
import { useGame } from '../net/store'
import { live } from '../scene/pieces/live'
import { useBoard } from '../scene/store'
import { borrowBoard } from './board'
import { momentOf, YOU } from './moments'
import { SCENES } from './script'

const [[castle], [roll, landed]] = SCENES
const before = useGame.getState()
const board = useBoard.getState()

beforeEach(() => vi.stubGlobal('document', { hidden: false }))
afterEach(() => {
  vi.unstubAllGlobals()
  useGame.setState(before)
  useBoard.setState(board)
})

it('puts the script on the real board and hears what the card would have sent', () => {
  const press = vi.fn()
  const { show, giveBack } = borrowBoard(press)
  show(castle, 'jump')
  expect(useGame.getState()).toMatchObject({ status: 'open', myId: YOU, state: { phase: momentOf('start').phase } })
  useGame.getState().send({ type: 'roll', dice: 1 })
  useGame.getState().send({ type: 'haggle', amount: 4000 })
  expect(press.mock.calls).toEqual([['roll'], ['haggle 4000']])
  giveBack()
})

it('takes as long as the roll does, and no time at all for the same moment again', () => {
  const { show, giveBack } = borrowBoard(vi.fn())
  show(castle, 'jump')
  expect(show(roll, 'step')).toBe(0)
  expect(show(landed, 'step')).toBeGreaterThan(1000)
  giveBack()
})

it('never lets a jump pass for something that happened in the game', () => {
  const follower = new Follower()
  const heard = vi.fn()
  const stop = useGame.subscribe(({ status, state }) => { if (follower.next({ state, live: status === 'open' })) heard() })
  const { show, giveBack } = borrowBoard(vi.fn())
  show(castle, 'jump')
  show(landed, 'jump')
  expect(heard).not.toHaveBeenCalled()
  show(roll, 'step')
  expect(heard).toHaveBeenCalledTimes(1)
  giveBack()
  stop()
})

it('leaves everything as it was', () => {
  const { show, giveBack } = borrowBoard(vi.fn())
  show(castle, 'jump')
  useBoard.setState({ shot: {} as never, tapped: {} as never })
  live.travelling = true
  giveBack()
  const { status, state, myId, error, send } = before
  expect(useGame.getState()).toMatchObject({ status, state, myId, error, send })
  expect(live.travelling).toBe(false)
  expect(useBoard.getState()).toMatchObject({ shot: null, tapped: null, viewing: null })
})
