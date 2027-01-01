import type { WebGLRenderer } from 'three'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { closeWorld, theWorld } from './theWorld'

const createWorld = vi.hoisted(() => vi.fn())
vi.mock('../../world', () => ({ createWorld }))
const gl = {} as WebGLRenderer

beforeEach(() => { vi.stubGlobal('window', new EventTarget()) })
afterEach(() => {
  vi.unstubAllGlobals()
  closeWorld()
  createWorld.mockReset()
})

it('is one for everybody who asks, with the detail of whoever asked first', async () => {
  createWorld.mockImplementation(() => ({ dispose: vi.fn() }))
  const world = await theWorld(gl, 'light')
  expect(await theWorld(gl, 'fine')).toBe(world)
  expect(createWorld.mock.calls).toEqual([[gl, 'light']])
})

it('lets go of the maps when it is closed, and begins again for another canvas', async () => {
  createWorld.mockImplementation(() => ({ dispose: vi.fn() }))
  const first = await theWorld(gl, 'light')
  const second = await theWorld({} as WebGLRenderer, 'fine')
  expect(second).not.toBe(first)
  expect(first.dispose).toHaveBeenCalledOnce()
  closeWorld()
  await vi.waitFor(() => expect(second.dispose).toHaveBeenCalledOnce())
})

it('may be asked for again after it could not be had', async () => {
  createWorld.mockImplementationOnce(() => { throw new Error('no line') }).mockImplementation(() => ({ dispose: vi.fn() }))
  await expect(theWorld(gl, 'light')).rejects.toThrow('no line')
  await expect(theWorld(gl, 'light')).resolves.toBeDefined()
})
