import { expect, it } from 'vitest'
import { hazeAt } from './haze'
import { MOODS } from './moods'
import { skyDots } from './reflections'

it('thins the air as the camera climbs, and never lets it close in below 700 m', () => {
  expect(hazeAt(3)).toEqual([1200, 17000])
  expect(hazeAt(700)).toEqual([1200, 17000])
  const [from, whole] = hazeAt(7000)
  expect(from).toBeCloseTo(1200 * 10 ** 0.8)
  expect(whole / from).toBeCloseTo(17000 / 1200)
})

it('keeps the approved dusk: a low sun, the lamps lit, and its exposure', () => {
  expect(MOODS.dusk).toMatchObject({ lit: 1, exposure: 1.62, power: 2.3, from: [-0.85, 0.15, -0.35] })
  expect(MOODS.day.lit).toBe(0)
})

it('mirrors the glow of the horizon, darker below it', () => {
  const dots = skyDots(MOODS.dusk)
  const light = (row: number) => dots[row * 64 * 4] + dots[row * 64 * 4 + 1] + dots[row * 64 * 4 + 2]
  expect(light(17)).toBeGreaterThan(light(31) * 3)
  expect(light(5)).toBeLessThan(light(17) / 5)
})
