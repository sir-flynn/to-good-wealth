import { expect, it } from 'vitest'
import { LEVELS } from '../levels'
import { AVENUE, halfWidth, type House, houses, SPIRE, SQUARE, STREET, TIP, toBoulevard, trees, WEDGE } from './plan'

function all(most: number): House[] {
  const making = houses(most)
  for (;;) {
    const { done, value } = making.next()
    if (done) return value
  }
}
const city = all(LEVELS.high.roofs)

it('has as many houses as the level allows, and the same ones each time', () => {
  expect(city.length).toBeLessThanOrEqual(LEVELS.high.roofs)
  expect(city.length).toBeGreaterThan(LEVELS.high.roofs * 0.8)
  expect(all(LEVELS.low.roofs)).toHaveLength(LEVELS.low.roofs)
  expect(all(LEVELS.low.roofs)).toEqual(all(LEVELS.low.roofs))
})

it('stands on dry land, and leaves the avenues, the square and the boulevard open', () => {
  for (const { x, z, wide, deep } of city) {
    expect(Math.abs(x)).toBeLessThan(halfWidth(z))
    expect(z).toBeGreaterThan(TIP)
    if (-z < 1000) {
      const off = Math.abs(((x - AVENUE.at) / AVENUE.every) - Math.round((x - AVENUE.at) / AVENUE.every)) * AVENUE.every
      expect(off - wide / 2).toBeGreaterThan(AVENUE.width / 2 - 1)
      const along = Math.abs(((z - STREET.at) / STREET.every) - Math.round((z - STREET.at) / STREET.every)) * STREET.every
      expect(along - deep / 2).toBeGreaterThan(STREET.width / 2 - 1)
      expect(toBoulevard(x, z)).toBeGreaterThan(15)
    }
    expect(x > SQUARE.x[0] && x < SQUARE.x[1] && z > SQUARE.z[0] && z < SQUARE.z[1]).toBe(false)
  }
  for (const { x, z } of [{ x: WEDGE.nose[0], z: WEDGE.nose[1] }, SPIRE]) for (const house of city) expect(Math.hypot(house.x - x, house.z - z)).toBeGreaterThan(15)
})

it('draws the nearest first, and lets no house in front of the table reach the balcony', () => {
  expect(city.every(({ z }, i) => i === 0 || z <= city[i - 1].z)).toBe(true)
  for (const { z, tall } of city) if (-z < 1500) expect(tall).toBeLessThan(200)
})

it('knows how high the sun reaches each of them', () => {
  const inSun = city.filter(({ lit, tall }) => lit < tall).length / city.length
  expect(inSun).toBeGreaterThan(0.5)
  expect(inSun).toBeLessThan(0.97)
  expect(city.every(({ lit }) => lit >= 0)).toBe(true)
})

it('has trees in the square alone', () => {
  const wood = trees(LEVELS.high.trees)
  expect(wood.length).toBeGreaterThan(150)
  for (const { x, z } of wood) expect(x > SQUARE.x[0] && x < SQUARE.x[1] && z > SQUARE.z[0] && z < SQUARE.z[1]).toBe(true)
})
