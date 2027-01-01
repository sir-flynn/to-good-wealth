import { Object3D, PerspectiveCamera, type WebGLRenderer } from 'three'
import { afterEach, expect, it } from 'vitest'
import { coming, compileFor } from './compile'

afterEach(() => { coming.gently = false })

function card() {
  const ready: (() => void)[] = []
  const gl = { getRenderTarget: () => null, setRenderTarget() {}, compileAsync: () => new Promise<void>((resolve) => { ready.push(resolve) }) }
  const ask = () => compileFor(null, gl as unknown as WebGLRenderer, new Object3D(), new PerspectiveCamera())
  return { ready, ask }
}
const turn = () => new Promise((resolve) => setTimeout(resolve))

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
