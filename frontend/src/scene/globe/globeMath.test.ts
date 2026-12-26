import { Vector3 } from 'three'
import { expect, it } from 'vitest'
import { PLACES } from '../places'
import { facing, gatherPins, placeVector } from './globeMath'

const VIEW = new Vector3(-0.4, 0.5, 0.8).normalize()

it.each([[51.5, -0.1], [-33.9, 18.4], [36.1, -115.2], [3.2, 73.2]])('turns %f, %f towards the viewer', (lat, lng) => {
  const seen = placeVector(lat, lng).applyQuaternion(facing(lat, lng, VIEW))
  expect(seen.distanceTo(VIEW)).toBeLessThan(1e-5)
})

it('keeps north upwards', () => {
  const north = placeVector(60, 10).applyQuaternion(facing(50, 10, VIEW))
  expect(north.y).toBeGreaterThan(VIEW.y)
})

it('gathers every real place into pins that stand clear of each other', () => {
  const pins = gatherPins(PLACES)
  expect(pins.reduce((sum, pin) => sum + pin.count, 0)).toBe(PLACES.length)
  expect(pins.length).toBeGreaterThan(10)
  pins.forEach((pin, i) => {
    pins.slice(i + 1).forEach(other => expect(pin.root.distanceTo(other.root)).toBeGreaterThan(0.06))
  })
})
