import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { useGame } from '../../net/store'
import { BOARD, useMissing } from '../../spare'

vi.mock('./composeFinish', () => { throw new Error('no such file') })

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('window', new EventTarget())
  useGame.setState({ status: 'open' })
})
afterEach(() => {
  useGame.setState({ status: 'idle' })
  useMissing.setState({ parts: [], waved: false })
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

it.each([['the first picture', BOARD], ['another level', undefined]])('says what is missing when the finish alone does not come for %s', async (_, what) => {
  const { fetchFinish } = await import('./finishing')
  void fetchFinish({ ao: 'soft', bloom: false, antialias: 'none' }, what)
  await vi.advanceTimersByTimeAsync(10_000)
  await vi.waitFor(() => expect(useMissing.getState().parts.map((part) => part.what)).toEqual([what ?? 'finish']))
})
