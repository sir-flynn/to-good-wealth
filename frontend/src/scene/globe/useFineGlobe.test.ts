import { afterEach, expect, it, vi } from 'vitest'
import { useBoard } from '../store'
import { useAway } from '../world/away'
import { calm } from './useFineGlobe'

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

it.each<[string, (on: boolean) => void]>([
  ['somebody has set off, though they do not hold the globe yet', on => useAway.setState({ folded: on })],
  ['a piece is on its way', on => useBoard.setState({ moving: on ? ['me'] : [] })],
])('changes no globe while %s', async (_, set) => {
  vi.useFakeTimers()
  vi.stubGlobal('document', { hidden: false })
  const changed = vi.fn()
  set(true)
  void calm(new AbortController().signal).then(changed)
  await vi.advanceTimersByTimeAsync(5000)
  expect(changed).not.toHaveBeenCalled()
  set(false)
  await vi.advanceTimersByTimeAsync(500)
  expect(changed).toHaveBeenCalledOnce()
})
