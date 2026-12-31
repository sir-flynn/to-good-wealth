import { type Scene, WebGLCoordinateSystem, type WebGLRenderer, type WebGLRenderTarget } from 'three'
import { expect, it, vi } from 'vitest'
import { MOODS } from './moods'
import { createReflector } from './reflections'

function setUp() {
  const drawn: string[] = []
  const compiled: string[] = []
  const done: (() => void)[] = []
  let target: WebGLRenderTarget | null = null
  const gl = {
    coordinateSystem: WebGLCoordinateSystem, autoClear: true, xr: { enabled: false }, getRenderTarget: () => target, getActiveCubeFace: () => 0, getActiveMipmapLevel: () => 0,
    setRenderTarget(to: WebGLRenderTarget | null) { target = to },
    clear: vi.fn(), clearDepth: vi.fn(), getClearColor: vi.fn(), getClearAlpha: () => 1, setClearColor: vi.fn(),
    render: (scene: Scene) => { drawn.push(scene.type) },
    compileAsync: (scene: Scene) => {
      compiled.push(scene.type)
      return new Promise<void>((resolve) => done.push(resolve))
    },
  }
  return { gl: gl as unknown as WebGLRenderer, drawn, compiled, finish: () => { for (const each of done) each() }, target: () => target }
}

it('prepares the shaders and draws nothing until they are ready', async () => {
  const { gl, drawn, compiled, finish, target } = setUp()
  const reflector = createReflector(gl)
  let ready = false
  const waiting = reflector.prepare(MOODS.dusk).then(() => { ready = true })
  await Promise.resolve()
  expect(compiled.length).toBeGreaterThan(1)
  expect([drawn.length, ready, target()]).toEqual([0, false, null])
  finish()
  await waiting
  reflector.of(MOODS.dusk)
  expect(drawn).toHaveLength(compiled.length)
  expect(target()).toBeNull()
})
