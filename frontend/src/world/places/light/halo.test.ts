import type { SpriteMaterial } from 'three'
import { expect, it } from 'vitest'
import { createHalo, HALO, haloAt, haloFall } from './halo'

// The owner loves this light. These are the strengths he approved, at the distances the mock-up was measured from.
it.each([[3185, 0.62], [1950, 0.62], [1732, 0.5845], [1097, 0.2466], [694, 0.0439], [450, 0], [440, 0], [0, 0]])('shines from %i m as it was approved', (metres, strength) => {
  expect(haloAt(metres)).toBeCloseTo(strength, 3)
})

it('swells and fades without a step, on the way in and on the way out', () => {
  for (let metres = 0; metres < 4000; metres += 10) expect(Math.abs(haloAt(metres + 10) - haloAt(metres))).toBeLessThan(0.007)
})

it('falls off softly from its middle', () => {
  for (const [at, strength] of HALO.fall) expect(haloFall(at)).toBeCloseTo(strength)
  expect(haloFall(0.06)).toBeCloseTo(0.8)
  expect(haloFall(1.3)).toBe(0)
})

it('stands before everything, trees and haze as well, as light in a lens does', () => {
  const { halo, show } = createHalo()
  const material = halo.material as SpriteMaterial
  expect(material).toMatchObject({ depthTest: false, depthWrite: false, fog: false, transparent: true })
  expect(halo.scale.toArray()).toEqual([420, 190, 1])
  expect(halo.position.toArray()).toEqual([0, 12, 0])
  show(2000, true)
  expect([halo.visible, material.opacity]).toEqual([true, 0.62])
})

it('is there at dusk alone, and gone at the door', () => {
  const { halo, show } = createHalo()
  show(2000, false)
  expect(halo.visible).toBe(false)
  show(2000, true)
  show(55, true)
  expect(halo.visible).toBe(false)
})
