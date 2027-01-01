import { type Mesh, PlaneGeometry, Mesh as Thing, Scene, Texture, WebGLRenderTarget } from 'three'
import { expect, it, vi } from 'vitest'
import { createFinishes } from '../kit/finishes'
import { shownOf } from './shown'

it('lets go of the mirror of the lake with the place, once, whether or not it was ever drawn', async () => {
  const shown = (await shownOf('lake-cabin'))!
  const square = { x: 0, z: 0, span: 1 }
  const map = { look: new Texture(), lie: new Texture(), half: 1, steep: 1, about: { x: 0, z: 0, step: [1, 0, 0, 1] as [number, number, number, number] } }
  for (const drawn of [false, true]) {
    const finishes = createFinishes(new Texture(), [map, map, map], { near: new Texture(), far: new Texture(), nearSquare: square, farSquare: square, middle: [0, 0] }, { finishes: shown.finishes })
    const held: WebGLRenderTarget[] = []
    for (const name of Object.keys(shown.finishes!)) {
      const material = finishes.of(name)
      const { uMirror } = (material.userData.uniforms ?? {}) as Record<string, { value: Texture & { renderTarget?: WebGLRenderTarget } }>
      if (!uMirror?.value.renderTarget) continue
      held.push(uMirror.value.renderTarget)
      const [scene, lake] = [new Scene(), new Thing(new PlaneGeometry(), material) as Mesh]
      if (drawn) material.onBeforeRender(null as never, scene.add(lake), null as never, null as never, lake as never, null as never)
    }
    expect(held).toHaveLength(2) // a smaller one for small screens, and a place only ever makes the one that it draws
    const gone = held.map((target) => {
      const times = { times: 0 }
      target.addEventListener('dispose', () => { times.times++ })
      return times
    })
    expect(finishes.bytes).toBe((640 * 320 + 512 * 256) * 8)
    finishes.dispose()
    expect(gone).toEqual([{ times: 1 }, { times: 1 }])
  }
})

it('has the three walls of mirror in the desert draw into one picture, and lets go of it once', async () => {
  const shown = (await shownOf('invisible-house'))!
  const square = { x: 0, z: 0, span: 1 }
  const map = { look: new Texture(), lie: new Texture(), half: 1, steep: 1, about: { x: 0, z: 0, step: [1, 0, 0, 1] as [number, number, number, number] } }
  // megabytes that are left for them beside all else that a place at each level has on the card: see section 5 of design/mock-up/journey.md
  for (const [level, bytes, most] of [['Small', 1024 * 400 * (4 + 4) * 3, 10.4], ['Half', 1536 * 368 * (4 + 4) * 3, 14], ['Full', 2048 * 576 * (4 + 4) * 5, 52]] as const) {
    const finishes = createFinishes(new Texture(), [map, map, map], { near: new Texture(), far: new Texture(), nearSquare: square, farSquare: square, middle: [0, 0] }, { finishes: shown.finishes })
    expect(finishes.bytes).toBe(0)
    for (const wall of ['Front', 'Back', 'End']) finishes.of(`mirror${wall}${level}`)
    expect(finishes.bytes).toBe(bytes)
    expect(bytes / 1e6).toBeLessThan(most)
    let gone = 0
    const freed = vi.spyOn(WebGLRenderTarget.prototype, 'dispose').mockImplementation(() => { gone++ })
    finishes.dispose()
    freed.mockRestore()
    expect(gone).toBe(1)
  }
})
