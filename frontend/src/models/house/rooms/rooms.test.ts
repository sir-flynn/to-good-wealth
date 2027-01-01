import type { BufferGeometry } from 'three'
import { describe, expect, it } from 'vitest'
import { DAY_MS, dayAt, DUSK_T } from '../../../environment/clock'
import { buildHouse } from '../build'
import { buildModel } from '../../sculpt/model'
import { buildRooms, type RoomsGeometry } from './build'
import { lampsOf } from './lampTimes'
import { ROOMS } from './names'
import type { Making } from './setting'

/** Triangles for all the rooms together, and for what only those who come close are shown. The house itself keeps to its own limit. */
const LIMITS: Record<Making, { rooms: number; close: number }> = { plain: { rooms: 18_000, close: 0 }, soft: { rooms: 65_000, close: 8_000 }, fine: { rooms: 105_000, close: 11_000 } }
const MAKINGS = Object.keys(LIMITS) as Making[]
const triangles = (rooms: RoomsGeometry) => Object.values(rooms).reduce((sum, part: BufferGeometry | null) => sum + (part?.index?.count ?? 0) / 3, 0)

describe.each(MAKINGS)('%s rooms', (making) => {
  const made = { rooms: buildRooms(making, 'rooms'), close: buildRooms(making, 'close') }

  it('keep to their triangles', () => {
    for (const part of ['rooms', 'close'] as const) expect(triangles(made[part]), part).toBeLessThanOrEqual(LIMITS[making][part])
  })

  it('are whole, and stay within the house and its terrace', () => {
    const house = buildModel(buildHouse, 'low').solid
    house.computeBoundingBox()
    for (const part of [made.rooms, made.close]) for (const geometry of Object.values(part) as (BufferGeometry | null)[]) {
      if (!geometry) continue
      for (const { array } of Object.values(geometry.attributes)) expect(array.every(Number.isFinite)).toBe(true)
      expect((geometry.index!.array as Uint32Array).reduce((most, corner) => Math.max(most, corner), 0)).toBeLessThan(geometry.getAttribute('position').count)
      geometry.computeBoundingBox()
      for (const axis of ['x', 'y', 'z'] as const) {
        expect(geometry.boundingBox!.min[axis]).toBeGreaterThanOrEqual(house.boundingBox!.min[axis])
        expect(geometry.boundingBox!.max[axis]).toBeLessThanOrEqual(house.boundingBox!.max[axis])
      }
    }
  })

  it('have daylight from the glass to the wall behind, and the sun only below a skylight', () => {
    const { day, place, position, normal } = made.rooms.inside!.attributes
    const floors = ROOMS.map(() => ({ front: 0, back: Infinity, sun: 0 }))
    for (let i = 0; i < day.count; i++) {
      const room = floors[Math.round(place.getX(i) / 16)]
      room.sun = Math.max(room.sun, day.getW(i))
      if (normal.getY(i) < 0.99) continue
      room.front = Math.max(room.front, day.getY(i))
      if (position.getZ(i) < -3.2) room.back = Math.min(room.back, day.getY(i))
    }
    ROOMS.forEach((name, i) => {
      if (name === 'terrace') return
      expect(floors[i].front, name).toBeGreaterThan(0.4)
      expect(floors[i].back, name).toBeLessThan(floors[i].front * 0.8)
      const below = !['living', 'dining', 'hall', 'younger'].includes(name)
      expect(floors[i].sun > 0.5, name).toBe(below)
    })
  })

  it('leave no room in the dark, or without its share of the day', () => {
    const { light, place } = made.rooms.inside!.attributes
    const found = ROOMS.map(() => ({ lamp: 0, day: 0 }))
    for (let i = 0; i < light.count; i++) {
      const room = found[Math.round(place.getX(i) / 16)]
      room.lamp = Math.max(room.lamp, light.getX(i))
      room.day = Math.max(room.day, light.getW(i))
    }
    ROOMS.forEach((name, i) => {
      if (name === 'terrace') return
      expect(found[i].lamp, name).toBeGreaterThan(0.35)
      expect(found[i].day, name).toBeGreaterThan(0.2)
    })
  })
})

describe('the lamps', () => {
  it('are all lit at dusk, and none by day', () => {
    for (const room of ROOMS) expect([lampsOf(room, DUSK_T, 1), lampsOf(room, 0.3, 0)], room).toEqual([1, 0])
  })

  it('come on room by room, not all in one second', () => {
    const halfWay = ROOMS.map((room) => {
      for (let t = 0.5; ; t += 0.0005) if (lampsOf(room, t, dayAt(t).lamps) > 0.5) return t * DAY_MS
    })
    expect(Math.max(...halfWay) - Math.min(...halfWay)).toBeGreaterThan(3000)
    expect(new Set(halfWay).size).toBe(ROOMS.length)
  })

  it('go out late at night where somebody sleeps, and a few stay', () => {
    const late = Object.fromEntries(ROOMS.map((room) => [room, lampsOf(room, 0.95, 1)]))
    expect(late).toMatchObject({ younger: 0, kitchen: 0, study: 0, bath: 0, terrace: 1 })
    expect(late.living).toBeGreaterThan(0.3)
    expect(late.bedroom).toBeGreaterThan(0.3)
    expect(lampsOf('younger', 0.02, 1)).toBe(0) // the night goes on past midnight
  })
})
