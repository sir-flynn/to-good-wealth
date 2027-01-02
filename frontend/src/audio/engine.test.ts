import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { Engine } from './engine'
import { Graph } from './graph'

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
  addEventListener = (_event: string, _tell: () => void) => {}
}

/** One whose sound device can fail. It lets the page start it whenever `ready`, and says when it stops. */
class ShakyContext extends LeavingContext {
  static made: ShakyContext[] = []
  static ready = true
  asked = 0
  private told = () => {}

  constructor() {
    super()
    ShakyContext.made.push(this)
  }

  resume = () => {
    this.asked++
    if (!ShakyContext.ready) return Promise.reject(new Error('Failed to start the audio device')) as never
    this.become('running')
    return Promise.resolve() as never
  }

  suspend = () => {
    this.become('suspended')
    return Promise.resolve() as never
  }

  addEventListener = (_event: string, tell: () => void) => { this.told = tell }

  become(state: string) {
    this.state = state
    this.told()
  }
}

/** An engine on a shaky device, after one press. */
function pressOnce(ready: boolean) {
  vi.useFakeTimers()
  vi.stubGlobal('window', globalThis)
  vi.stubGlobal('AudioContext', ShakyContext)
  ShakyContext.made = []
  ShakyContext.ready = ready
  const engine = new Engine()
  engine.unlock()
  return { engine, context: ShakyContext.made[0] }
}

beforeEach(() => {
  vi.stubGlobal('AudioContext', LeavingContext)
  vi.stubGlobal('Audio', class { src = ''; addEventListener() {} play() { return Promise.resolve() } pause() {} })
  vi.stubGlobal('document', { hidden: false })
  vi.stubGlobal('fetch', () => Promise.resolve({ ok: false }))
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

it('takes no harm when the page goes while the sound is starting or stopping', () => {
  const engine = new Engine()
  engine.unlock()
  engine.sleep()
  engine.wake()
  expect(answers).toHaveLength(3)
  for (const { then } of answers) expect(then).toHaveBeenCalledWith(undefined, expect.any(Function)) // nothing is left for the console
})

it('starts without another press once a device that was refused is ready', async () => {
  const { context } = pressOnce(false)
  await vi.advanceTimersByTimeAsync(5000)
  expect(context.state).toBe('suspended')
  ShakyContext.ready = true
  await vi.advanceTimersByTimeAsync(1000)
  expect(context.state).toBe('running')
})

it('starts again when the browser gives the device up after saying that it runs', async () => {
  const { context } = pressOnce(true)
  context.become('suspended')
  await vi.advanceTimersByTimeAsync(1000)
  expect(context.state).toBe('running')
  await vi.advanceTimersByTimeAsync(60_000)
  expect(context.asked).toBe(2) // and leaves it alone once it runs
})

it('stays quiet in a hidden tab, and starts when it is seen again', async () => {
  const { engine, context } = pressOnce(true)
  vi.stubGlobal('document', { hidden: true })
  engine.sleep()
  await vi.advanceTimersByTimeAsync(60_000)
  expect(context.state).toBe('suspended')
  expect(context.asked).toBe(1)
  vi.stubGlobal('document', { hidden: false })
  engine.wake()
  expect(context.state).toBe('running')
})

/** As in Chrome, which builds a desk without a sound device and is asked for one afterwards. */
class UnheardContext extends ShakyContext {
  sinkId: string | object
  static opens = true

  constructor({ sinkId }: { sinkId?: object } = {}) {
    super()
    this.sinkId = sinkId ?? ''
  }

  setSinkId = vi.fn(async (id: string) => {
    if (!UnheardContext.opens) throw new Error('Failed to open the audio device')
    this.sinkId = id
  })
}

it('asks for the sound device once the desk is built, and again if that was refused', async () => {
  vi.useFakeTimers()
  vi.stubGlobal('navigator', { userAgentData: {} })
  vi.stubGlobal('window', globalThis)
  vi.stubGlobal('AudioContext', UnheardContext)
  ShakyContext.made = []
  ShakyContext.ready = true
  UnheardContext.opens = false
  const engine = new Engine()
  engine.unlock()
  engine.unlock()
  const context = ShakyContext.made[0] as UnheardContext
  await vi.advanceTimersByTimeAsync(500)
  expect(context.setSinkId).toHaveBeenCalledOnce()
  expect(context.state).toBe('suspended')
  UnheardContext.opens = true
  await vi.advanceTimersByTimeAsync(1000)
  expect([context.sinkId, context.state]).toEqual(['', 'running'])
})

it('has a browser other than Chrome open its sound device with the desk, whatever else it knows of', () => {
  vi.stubGlobal('window', globalThis)
  vi.stubGlobal('navigator', {})
  vi.stubGlobal('AudioContext', UnheardContext)
  ShakyContext.made = []
  ShakyContext.ready = true
  new Engine().unlock()
  const context = ShakyContext.made[0] as UnheardContext
  expect([context.sinkId, context.state]).toEqual(['', 'running'])
  expect(context.setSinkId).not.toHaveBeenCalled()
})

it.each(['the player', 'the desk'])('gives up on a sound device that never answers %s, and tries again at the next press', async (who) => {
  vi.useFakeTimers()
  vi.stubGlobal('navigator', { userAgentData: {} })
  vi.stubGlobal('window', globalThis)
  const asked = vi.fn()
  let answers = false
  const ask = () => {
    asked()
    return answers ? Promise.resolve() : new Promise<never>(() => {})
  }
  if (who === 'the player') vi.stubGlobal('Audio', class { src = ''; addEventListener() {} play = ask; pause() {} })
  vi.stubGlobal('AudioContext', class extends UnheardContext {
    setSinkId = vi.fn(async (id: string) => {
      if (who === 'the desk') await ask()
      this.sinkId = id
    })
  })
  ShakyContext.ready = true
  const graph = new Graph({ master: 1, music: 1, ambience: 1, effects: 1 })
  const first = expect(graph.start()).rejects.toThrow('did not open')
  await vi.advanceTimersByTimeAsync(5_000)
  await first
  answers = true
  await graph.start() // the next press
  expect([asked.mock.calls.length, graph.isOn]).toEqual([2, true])
})

it('asks a device that never opens less and less often, and at once at the next press', async () => {
  const { engine, context } = pressOnce(false)
  await vi.advanceTimersByTimeAsync(600_000)
  const before = context.asked
  expect(before).toBeLessThan(25)
  ShakyContext.ready = true
  engine.unlock()
  await vi.advanceTimersByTimeAsync(0)
  expect([context.asked, context.state]).toEqual([before + 1, 'running'])
})
