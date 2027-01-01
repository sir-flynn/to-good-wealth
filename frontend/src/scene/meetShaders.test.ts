import type { WebGLRenderer } from 'three'
import { expect, it, vi } from 'vitest'
import { meetShaders } from './meetShaders'

const shader = (meet: () => void = () => {}, isReady = () => true) => ({ program: {} as object | undefined, isReady, getUniforms: vi.fn(meet) })
const drawing = (...programs: ReturnType<typeof shader>[]) => ({ info: { programs }, getContext: () => context }) as unknown as WebGLRenderer
const context = { lost: false, isContextLost: () => context.lost }

it('meets every shader', async () => {
  const [one, two] = [shader(), shader()]
  await meetShaders(drawing(one, two), () => true)
  expect(one.getUniforms).toHaveBeenCalledOnce()
  expect(two.getUniforms).toHaveBeenCalledOnce()
})

it('leaves alone a shader that was thrown away meanwhile, and goes on to the next', async () => {
  const [gone, last] = [shader(), shader()]
  const first = shader(() => { gone.program = undefined })
  await meetShaders(drawing(first, gone, last), () => true)
  expect(gone.getUniforms).not.toHaveBeenCalled()
  expect(last.getUniforms).toHaveBeenCalledOnce()
})

it('stops when nobody waits for it any more', async () => {
  const one = shader()
  await meetShaders(drawing(one), () => false)
  expect(one.getUniforms).not.toHaveBeenCalled()
})

it('spends no time on those that have been met', async () => {
  const [old, fresh] = [shader(), shader()]
  await meetShaders(drawing(old, fresh), () => true, new Set([old]))
  expect(old.getUniforms).not.toHaveBeenCalled()
  expect(fresh.getUniforms).toHaveBeenCalledOnce()
})

it('goes on with the others while one is not ready, and does not ask after that one until it is', async () => {
  let ready = false
  const slow = shader(() => expect(ready).toBe(true), () => ready)
  const quick = shader(() => { setTimeout(() => { ready = true }, 30) })
  await meetShaders(drawing(slow, quick), () => true)
  expect(quick.getUniforms).toHaveBeenCalledOnce()
  expect(slow.getUniforms).toHaveBeenCalledOnce()
})

it('gives up on a shader that is never ready, after a while or as soon as the card has given up', async () => {
  vi.useFakeTimers()
  const [never, last] = [shader(undefined, () => false), shader()]
  let met = false
  const meet = () => { met = false; return meetShaders(drawing(never, last), () => true).then(() => { met = true }) }
  void meet()
  await vi.advanceTimersByTimeAsync(5000)
  expect([met, last.getUniforms.mock.calls.length]).toEqual([false, 1])
  await vi.advanceTimersByTimeAsync(20_000)
  expect(met).toBe(true)
  void meet()
  context.lost = true
  await vi.advanceTimersByTimeAsync(20)
  expect(met).toBe(true)
  expect(never.getUniforms).not.toHaveBeenCalled()
  context.lost = false
  vi.useRealTimers()
})
