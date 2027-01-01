import { afterEach, expect, it, vi } from 'vitest'
import { mount } from '../../ui/logic/testMount'
import { useGuide } from './guide'
import { useFetched } from './useFetched'

const Part = () => null
const wish = { playerId: 'me', block: null }
Object.assign(globalThis, { addEventListener() {}, removeEventListener() {} }) // it listens for the line to come back
const settle = () => new Promise((resolve) => setTimeout(resolve, 0))
afterEach(() => {
  useGuide.setState(useGuide.getInitialState(), true)
  vi.restoreAllMocks()
})

it('fetches nothing until it is wanted, asks again after a failure whenever somebody would like to go, and then no more', async () => {
  const said = vi.spyOn(console, 'error').mockImplementation(() => {})
  const fetchIt = vi.fn().mockRejectedValueOnce(new Error('No line')).mockResolvedValue(Part)
  const part = mount(({ wanted }: { wanted: boolean }) => useFetched(fetchIt, wanted))
  part.render({ wanted: false })
  await settle()
  expect(fetchIt).not.toHaveBeenCalled()
  useGuide.setState({ wish })
  part.render({ wanted: true })
  await settle()
  expect([part.now(), useGuide.getState().failed, useGuide.getState().wish]).toEqual([null, wish, null])
  expect(said).toHaveBeenCalledOnce()
  for (const asks of [1, 2]) {
    useGuide.setState({ asks })
    await settle()
    expect(part.now()).toBe(Part)
  }
  expect(fetchIt).toHaveBeenCalledTimes(2)
  part.unmount()
})
