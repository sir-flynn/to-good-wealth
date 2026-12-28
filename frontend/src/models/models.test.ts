import { describe, expect, it } from 'vitest'
import { DREAM_IDS, type PlaceCategory } from '../net/protocol'
import { loadDream, type SculptureId } from './dreams/load/loadDream'
import { buildHouse } from './house/build'
import { buildMarker } from './markers/builders'
import { HULL } from './dreams/yachtHull'
import { Sculptor } from './sculpt/Sculptor'

const DETAILS = ['low', 'high'] as const
const DREAM_LIMIT = { low: 9000, high: 25000 }
const CATEGORIES: PlaceCategory[] = ['restaurant', 'hotel', 'bar', 'club', 'harbour', 'airfield', 'store', 'landmark']

function measure(build: (solid: Sculptor, glass: Sculptor) => void) {
  const parts = [new Sculptor(), new Sculptor()] as const
  build(...parts)
  const [solid, glass] = parts.map((part) => part.build())
  solid.computeBoundingBox()
  const values = Array.from(solid.getAttribute('position').array).concat(Array.from(solid.getAttribute('normal').array))
  const triangles = ((solid.index?.count ?? 0) + (glass.index?.count ?? 0)) / 3
  return { triangles, bounds: solid.boundingBox!, finite: values.every(Number.isFinite) }
}

describe.each(DETAILS)('%s detail', (detail) => {
  it('keeps the house within its triangle budget', () => {
    const { triangles, finite } = measure((s, g) => buildHouse(s, g, detail))
    expect(finite).toBe(true)
    expect(triangles).toBeLessThan(detail === 'high' ? 15000 : 5000)
  })

  it.each<SculptureId>([...DREAM_IDS, 'aqualot-berth'])('%s fits its plot and budget', async (dreamId) => {
    const build = await loadDream(dreamId)
    const { triangles, bounds, finite } = measure((s, g) => build(s, g, detail))
    expect(finite).toBe(true)
    expect(triangles).toBeLessThan(DREAM_LIMIT[detail])
    for (const axis of ['x', 'z'] as const) {
      expect(bounds.min[axis]).toBeGreaterThanOrEqual(-1.5)
      expect(bounds.max[axis]).toBeLessThanOrEqual(1.5)
    }
    expect(bounds.min.y).toBeGreaterThanOrEqual(-0.001)
    expect(bounds.max.y).toBeLessThanOrEqual(2.2)
  })

  it('keeps Aqualot within the budget of a dream, afloat and centred where she lies', async () => {
    const build = await loadDream('aqualot-at-sea')
    const { triangles, bounds, finite } = measure((s, g) => build(s, g, detail))
    expect(finite).toBe(true)
    expect(triangles).toBeLessThan(DREAM_LIMIT[detail])
    expect(bounds.min.y).toBeLessThan(-0.05) // deeper than she rises as she rides
    expect(bounds.max.x + bounds.min.x).toBeLessThan(0.2)
    expect(bounds.max.x - bounds.min.x).toBeCloseTo(HULL, 0)
  })
})

it.each(CATEGORIES)('the %s marker stays tiny', (category) => {
  const { triangles, bounds, finite } = measure((s) => buildMarker(s, category))
  expect(finite).toBe(true)
  expect(triangles).toBeLessThan(250)
  expect(bounds.max.y).toBeLessThan(0.34)
})
