import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const steps = vi.hoisted(() => ({ renderer: () => {}, rehearse: () => {} }))
vi.mock('../../scene/rehearse', () => ({ rehearse: async (_: unknown, work: () => void) => { steps.rehearse(); work() } }))
vi.mock('../../scene/cardDone', () => ({ board: { gl: null }, cardDone: async () => {} }))
vi.mock('three', async (real) => {
  const target = { dispose() {}, texture: null }
  return {
    ...await real<typeof import('three')>(),
    PMREMGenerator: class { fromScene() { return target } dispose() {} },
    WebGLRenderer: class {
      shadowMap = {}
      context: Context
      constructor({ context }: { context: Context }) {
        steps.renderer()
        this.context = context
      }
      getContext() { return this.context }
      setSize() {}
      compile() {}
      setRenderTarget() {}
      dispose() {}
      forceContextLoss() { this.context.getExtension('WEBGL_lose_context')!.loseContext!() }
    },
  }
})
const { Studio } = await import('./Studio')

class Context {
  lost = 0
  asked: string[] = []
  isContextLost() { return this.lost > 0 }
  getExtension(name: string): { loseContext?: () => void } | null {
    if (name === 'WEBGL_lose_context') return { loseContext: () => { this.lost++ } }
    this.asked.push(name)
    return null
  }
}
let context: Context
beforeEach(() => {
  context = new Context()
  Object.assign(steps, { renderer: () => {}, rehearse: () => {} })
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => context }) })
})
afterEach(() => { vi.unstubAllGlobals() })

it('keeps its context for as long as it is open', async () => {
  const studio = await Studio.open(() => true)
  expect([studio !== null, context.lost]).toEqual([true, 0])
  studio!.dispose()
  expect(context.lost).toBe(1)
})

it('asks the card for no more once nobody waits for it, and gives its context back', async () => {
  let looks = 0
  expect(await Studio.open(() => ++looks < 4)).toBeNull()
  expect(context.asked.length).toBeLessThan(3)
  expect(context.lost).toBe(1)
})

it('gives its context back once, however late nobody wants it any more', async () => {
  let wanted = true
  steps.rehearse = () => { wanted = false }
  expect(await Studio.open(() => wanted)).toBeNull()
  expect(context.lost).toBe(1)
})

it.each(['renderer', 'rehearse'] as const)('gives its context back after an error in its %s', async (step) => {
  steps[step] = () => { throw new Error('No room') }
  await expect(Studio.open(() => true)).rejects.toThrow('No room')
  expect(context.lost).toBe(1)
})

it('is not opened on a card that gave up meanwhile, so that the picker falls back to names', async () => {
  steps.rehearse = () => { context.lost = 1 }
  await expect(Studio.open(() => true)).rejects.toThrow('given up')
})
