import { Quaternion, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { PLACES } from '../places'
import { drifting, facing, gatherPins, placeVector, yawOf } from './globeMath'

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

it.each([-3, -1.9, 0, 0.7, 3])('goes on drifting from where it was left, %f round', yaw => {
  expect(Math.cos(yawOf(drifting(yaw)) - yaw)).toBeCloseTo(1, 6)
})

it('drifts on from the nearest it can come to however a journey left it', () => {
  const left = facing(56, -4, VIEW)
  const nearest = left.angleTo(drifting(yawOf(left)))
  for (let yaw = 0; yaw < 6.3; yaw += 0.1) expect(left.angleTo(drifting(yaw, new Quaternion()))).toBeGreaterThanOrEqual(nearest - 1e-6)
})
