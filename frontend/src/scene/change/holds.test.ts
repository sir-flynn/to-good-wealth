import { BoxGeometry, type MeshBasicMaterial } from 'three'
import { expect, it, vi } from 'vitest'
import { Holds } from './holds'

const thing = () => {
  const shape = new BoxGeometry()
  const gone = vi.fn()
  shape.addEventListener('dispose', gone)
  return { shape, gone }
}

it('answers only afterwards whoever lets go of something that is held', () => {
  const [{ shape, gone }, kept] = [thing(), thing()]
  const holds = new Holds()
  for (const each of [shape, shape, kept.shape]) holds.keep(each)
  shape.dispose()
  shape.dispose()
  expect(gone).not.toHaveBeenCalled()
  holds.end()
  expect(gone).toHaveBeenCalledOnce()
  expect(kept.gone).not.toHaveBeenCalled()
  kept.shape.dispose()
  expect(kept.gone).toHaveBeenCalledOnce()
})

it('keeps what is in use again, which may still be let go of later', () => {
  const { shape, gone } = thing()
  const holds = new Holds()
  holds.keep(shape)
  shape.dispose()
  holds.end((each) => each === shape)
  expect(gone).not.toHaveBeenCalled()
  shape.dispose()
  expect(gone).toHaveBeenCalledOnce()
})

it('gives a thing its own way of going back', () => {
  const own = vi.fn()
  const mirror = { dispose: own } as unknown as MeshBasicMaterial
  const holds = new Holds()
  holds.keep(mirror)
  mirror.dispose()
  expect(own).not.toHaveBeenCalled()
  holds.end()
  expect(own).toHaveBeenCalledOnce()
  expect(mirror.dispose).toBe(own)
})
