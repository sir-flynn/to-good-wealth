import { MeshStandardMaterial } from 'three'
import { expect, it } from 'vitest'
import { soaking } from './wetness'

it('darkens stone in the rain without polishing it, and dries it again', () => {
  const stone = new MeshStandardMaterial({ color: '#c4adc4', roughness: 0.7 })
  const dry = stone.color.clone()
  const soak = soaking([stone])
  soak(1)
  expect(stone.color.r).toBeLessThan(dry.r)
  expect(stone.roughness).toBeGreaterThan(0.5) // any smoother and it glares under the icons on a phone
  soak(0)
  expect([stone.color.r, stone.roughness]).toEqual([dry.r, 0.7])
})
