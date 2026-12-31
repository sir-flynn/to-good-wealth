import { expect, it } from 'vitest'
import { fromEarth, lieOf, mayShare, onMap, toEarth } from './where'

const PLACE = { lat: 56.343, lng: -2.8, turn: 0 }
const wide = (half: number, turn = 0) => {
  const [lat, lng] = toEarth(PLACE, half * 0.25, -half * 0.3) // as far off as a shared map may be
  return { lat, lng, turn, half }
}

it('goes out over the earth and back, also over the date line', () => {
  for (const spot of [PLACE, { lat: -16.5, lng: 179.9, turn: 12 }]) {
    const there = toEarth(spot, 90_000, -40_000)
    const [right, up] = fromEarth(spot, ...there)
    expect(right).toBeCloseTo(90_000, 3)
    expect(up).toBeCloseTo(-40_000, 3)
  }
})

it('leaves a map of the place\'s own where it is', () => {
  const lie = lieOf({ ...PLACE, half: 3125 }, PLACE)
  expect([lie.x, lie.z, lie.ball]).toEqual([0, 0, null])
  const [right, down] = onMap(lie, 120, -900)
  expect(right).toBeCloseTo(120, 3)
  expect(down).toBeCloseTo(-900, 3)
})

it('finds the same ground on a shared map as on the place\'s own, to within a dot of the picture', () => {
  for (const half of [3125, 12_500, 50_000, 200_000, 800_000, 3_200_000]) {
    for (const turn of [0, 1.458]) {
      const map = wide(half, turn)
      const lie = lieOf(map, PLACE)
      for (const [x, z] of [[0, 0], [half * 0.5, 0], [-half * 0.4, half * 0.4], [half * 0.1, -half * 0.6]]) {
        const [right, down] = onMap(lie, x, z)
        const [trueRight, up] = fromEarth(map, ...toEarth(PLACE, x, -z))
        expect(Math.hypot(right - trueRight, down + up)).toBeLessThan((2 * half) / 2048)
      }
    }
  }
})

it('shares a map only as far from its middle as leaves room for the next one in', () => {
  const map = { ...PLACE, half: 50_000 }
  expect(mayShare(map, { lat: 56.343, lng: -2.5 })).toBe(true) // 18.5 km
  expect(mayShare(map, { lat: 56.343, lng: -2.45 })).toBe(false) // 21.6 km
  // a place a fifth out, and the next map about it with its own middle a fifth out the same way
  expect(2 * 0.2 + (2 * 0.2 + 1) / 4).toBeLessThan(0.8)
})
