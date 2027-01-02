import { expect, it } from 'vitest'
import { HOURS, lightOf } from './hours'
import { MOODS } from './moods'
import { sunAt } from './sun'

const bearing = ([east, , south]: readonly [number, number, number]) => (Math.atan2(east, -south) * 180 / Math.PI + 360) % 360

it('sets the sun where it goes down: in the west in spring, north of it in summer and south of it in winter', () => {
  expect(bearing(sunAt(51.5, 80, 1))).toBeCloseTo(270, -1)
  expect(bearing(sunAt(51.5, 172, 1))).toBeGreaterThan(300)
  expect(bearing(sunAt(51.5, 355, 1))).toBeLessThan(240)
  expect(bearing(sunAt(51.5, 80, 1, true))).toBeCloseTo(90, -1)
  expect(bearing(sunAt(-34, 355, 1))).toBeLessThan(250) // midsummer in the south
})

it('never sets it under the ground or nowhere, wherever a place is', () => {
  for (const lat of [-45, -20, 0, 25, 60, 67]) for (const day of [1, 90, 172, 266, 355]) {
    const from = sunAt(lat, day, 6)
    expect(from.every(Number.isFinite), `${lat} on day ${day}`).toBe(true)
    expect(from[1]).toBeGreaterThan(0)
  }
})

it('leaves places that say nothing of their light in the usual dusk, and lights every hour', () => {
  expect(lightOf(undefined, 50, 'dusk')).toEqual(MOODS.dusk)
  for (const hour of ['golden', 'dusk', 'blue'] as const) expect(lightOf({ hour, day: 200 }, 40, 'dusk').lit).toBe(HOURS[hour].lit)
  expect(lightOf({ hour: 'blue', day: 200 }, 40, 'day').lit).toBe(0)
})
