import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { Engine } from './engine'

const LEAVING = 'Navigated away from page' // what Firefox says to a sound desk that is still starting or stopping as its page goes

const part = () => ({ gain: { value: 0, setTargetAtTime: () => {} }, connect: (next: unknown) => next })

class LeavingContext {
  state = 'suspended'
  currentTime = 0
  createGain = part
  createMediaElementSource = part
  createDynamicsCompressor = () => ({ ...part(), threshold: {}, ratio: {}, attack: {}, release: {} })
  resume = () => Promise.reject(new Error(LEAVING))
  suspend = () => Promise.reject(new Error(LEAVING))
}

const unhandled = vi.fn()

beforeEach(() => {
  vi.stubGlobal('AudioContext', LeavingContext)
  vi.stubGlobal('Audio', class { src = ''; addEventListener() {} play() { return Promise.resolve() } pause() {} })
  vi.stubGlobal('document', { hidden: false })
  vi.stubGlobal('fetch', () => Promise.resolve({ ok: false }))
  process.on('unhandledRejection', unhandled)
})
afterEach(() => {
  process.off('unhandledRejection', unhandled)
  vi.unstubAllGlobals()
})

it('takes no harm when the page goes while the sound is starting or stopping', async () => {
  const engine = new Engine()
  engine.unlock()
  engine.sleep()
  engine.wake()
  await new Promise((resolve) => setTimeout(resolve, 10))
  expect(unhandled).not.toHaveBeenCalled()
})
