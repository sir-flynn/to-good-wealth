import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { Engine } from './engine'

/** Every answer the sound desk gave, and what was made of each. */
const answers: { then: ReturnType<typeof vi.spyOn> }[] = []

/** What Firefox says to a desk that is still starting or stopping as its page goes. */
function refuse() {
  const answer = Promise.reject(new Error('Navigated away from page'))
  answers.push({ then: vi.spyOn(answer, 'then') })
  return answer
}

const part = () => ({ gain: { value: 0, setTargetAtTime: () => {} }, connect: (next: unknown) => next })

class LeavingContext {
  state = 'suspended'
  currentTime = 0
  createGain = part
  createMediaElementSource = part
  createDynamicsCompressor = () => ({ ...part(), threshold: {}, ratio: {}, attack: {}, release: {} })
  resume = refuse
  suspend = refuse
}

beforeEach(() => {
  vi.stubGlobal('AudioContext', LeavingContext)
  vi.stubGlobal('Audio', class { src = ''; addEventListener() {} play() { return Promise.resolve() } pause() {} })
  vi.stubGlobal('document', { hidden: false })
  vi.stubGlobal('fetch', () => Promise.resolve({ ok: false }))
})
afterEach(() => vi.unstubAllGlobals())

it('takes no harm when the page goes while the sound is starting or stopping', () => {
  const engine = new Engine()
  engine.unlock()
  engine.sleep()
  engine.wake()
  expect(answers).toHaveLength(3)
  for (const { then } of answers) expect(then).toHaveBeenCalledWith(undefined, expect.any(Function)) // nothing is left for the console
})
