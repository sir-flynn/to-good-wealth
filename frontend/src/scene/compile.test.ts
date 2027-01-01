import { Object3D, PerspectiveCamera, type WebGLRenderer } from 'three'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { coming, compileFor } from './compile'
import { PATIENCE_MS } from './patience'

beforeEach(() => { vi.useFakeTimers() })
afterEach(async () => {
  await vi.runAllTimersAsync() // or what never came would still be waited for in the next test
  vi.useRealTimers()
  coming.gently = false
})

function card() {
  const ready: (() => void)[] = []
  const context = { lost: false, isContextLost: () => context.lost }
  const gl = { getContext: () => context, getRenderTarget: () => null, setRenderTarget() {}, compileAsync: () => new Promise<void>((resolve) => { ready.push(resolve) }) }
  const ask = (wanted?: () => boolean) => compileFor(null, gl as unknown as WebGLRenderer, new Object3D(), new PerspectiveCamera(), null, wanted)
  return { ready, ask, context }
}
const turn = () => vi.advanceTimersByTimeAsync(1)

it('asks for everything at once while nobody sees a picture', () => {
  const { ready, ask } = card()
  for (let i = 0; i < 3; i++) void ask()
  expect(ready).toHaveLength(3)
})

it('asks for one after the other beside a picture, and goes on after one that failed', async () => {
  const { ready, ask } = card()
  coming.gently = true
  const first = ask()
  const failed = compileFor(null, null as never, new Object3D(), new PerspectiveCamera())
  const last = ask()
  await turn()
  expect(ready).toHaveLength(1)
  ready[0]()
  await first
  await expect(failed).rejects.toThrow()
  await turn()
  expect(ready).toHaveLength(2)
  ready[1]()
  await last
})

it('never begins what nobody wants any more by the time its turn comes, and goes on to the next', async () => {
  const { ready, ask } = card()
  coming.gently = true
  let wanted = true
  const passes = [ask(), ask(() => wanted), ask(() => wanted)]
  const other = ask()
  await turn()
  wanted = false // as when somebody goes back to the level before
  ready[0]()
  await Promise.all(passes)
  await turn()
  expect(ready).toHaveLength(2)
  ready[1]()
  await other
})

it('waits only so long for a shader that is never ready, and goes on with the next one', async () => {
  const { ready, ask } = card()
  coming.gently = true
  const [never, next] = [ask(), ask()]
  await vi.advanceTimersByTimeAsync(PATIENCE_MS / 2)
  expect(ready).toHaveLength(1)
  await vi.advanceTimersByTimeAsync(PATIENCE_MS)
  await never
  expect(ready).toHaveLength(2)
  ready[1]()
  await next
})

it('waits no longer for a card that has given up', async () => {
  const { ready, ask, context } = card()
  coming.gently = true
  const all = [ask(), ask()]
  await turn()
  context.lost = true
  await vi.advanceTimersByTimeAsync(200)
  await Promise.all(all)
  expect(ready.length).toBeGreaterThan(0)
})
