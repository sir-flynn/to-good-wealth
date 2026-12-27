import { expect, it } from 'vitest'
import type { Craze } from '../../net/protocol'
import { DICE_DECK, GLOBE, LANDMARK, RINGS } from '../layout'
import { crazeLabel } from './CrazeLabel'
import { legacyLine } from './Landmark'
import { buildPlainBillMark, HALVED } from './plainBillMark'

it('marks the three bills of The Grind and the two setbacks of The Good Life', () => {
  expect(HALVED).toEqual([7, 15, 23].map(pos => ({ ring: 'inner', pos })).concat([6, 22].map(pos => ({ ring: 'outer', pos }))))
})

it('stands its mark on the paving, well within the corner of a space', () => {
  const mark = buildPlainBillMark()
  mark.computeBoundingBox()
  const { min, max } = mark.boundingBox!
  expect(min.y).toBeCloseTo(0, 2)
  expect(Math.max(max.x, max.z)).toBeLessThan(RINGS.inner.pitch * 0.15)
  expect(mark.attributes.position.count / 3).toBeLessThan(200)
})

it('puts the landmark in the court, clear of the globe, the dice and the paving', () => {
  const [reach, { across, deep, pitch }] = [0.46 * LANDMARK.scale, RINGS.inner]
  expect(Math.abs(LANDMARK.x) + reach).toBeLessThan((across / 2 - 1) * pitch)
  expect(LANDMARK.z + reach).toBeLessThan((deep / 2 - 1) * pitch)
  expect(Math.hypot(LANDMARK.x - GLOBE.position[0], LANDMARK.z - GLOBE.position[2])).toBeGreaterThan(reach + 1.32 * GLOBE.radius)
  expect(LANDMARK.x + reach).toBeLessThan(DICE_DECK.x - DICE_DECK.width / 2)
})

it('says who started it and what it has saved', () => {
  expect(legacyLine({ by: 'Priya', saved: 4310 })).toBe('Started by Priya. It has saved this table £4,310.')
  expect(legacyLine({ by: 'Priya', saved: 0 })).toBe('Started by Priya. It has not saved anybody anything yet.')
})

it('names what somebody is famous for until it is over', () => {
  const craze: Craze = { name: 'The Plain Bill', caption: 'the one from the bus', minutes: 60, left: 1, past: [] }
  expect(crazeLabel(craze)).toEqual({ title: 'The one from the bus', more: 'An hour' })
  expect(crazeLabel({ ...craze, spoiled: true })).toEqual({ title: 'The one from the bus', more: null })
  expect(crazeLabel({ ...craze, ended: 'sold' })).toBeNull()
})
