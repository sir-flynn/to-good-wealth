import type { WebGLRenderer } from 'three'
import { expect, it, vi } from 'vitest'
import { dotsOf, forgetDots, sidesFor } from '../../settings/fewerDots'
import type { Place } from '../places/place'
import { createOuting, type Fineness } from './outing'

/** Every picture that is made, by its size. */
const sizes = vi.hoisted(() => [] as number[][])
vi.mock('../planet/planet', () => ({ createPlanet: () => ({ dispose() {} }), setLens() {} }))
vi.mock('../planet/cutOut', () => ({ createCutOut: () => ({ dispose() {} }) }))
vi.mock('../../scene/stage/Showing', () => ({ Showing: class { dispose() {} } }))
vi.mock('../../scene/stage/likeScreen', () => ({ LikeScreen: class {
  target = { width: 0, height: 0 }
  setSize(width: number, height: number) { Object.assign(this.target, { width, height }); sizes.push([width, height]) }
  dispose() {}
} }))

it('has all the dots of a place again as soon as the player asks, and hears nothing once it has gone', () => {
  const gl = { getContext: () => ({ getExtension: () => null }) } as unknown as WebGLRenderer
  const dots = dotsOf('somewhere', [1])
  const fineness = { moving: 1e9, resting: 1e9, over: 1 } as Fineness
  const outing = createOuting(gl, { spot: {}, entries: [], maps: [], covers: [], metresInUnit: 1, place: { dispose() {} } as unknown as Place, fineness, dots } as unknown as Parameters<typeof createOuting>[1])
  outing.setSize(2000, 1000, 500_000)
  dots.fit(sidesFor(2))
  for (let i = 0; i < 9; i++) dots.hear(true, i * 3000)
  outing.setSize(2000, 1000, 500_000)
  expect(sizes.at(-2)).toEqual([1000, 500])
  sizes.length = 0
  forgetDots()
  expect(sizes).toEqual([[2000, 1000]])
  outing.dispose()
  const before = sizes.length
  forgetDots()
  expect(sizes).toHaveLength(before)
})
