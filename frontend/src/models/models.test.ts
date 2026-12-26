import { describe, expect, it } from 'vitest'
import { DREAM_IDS, type PlaceCategory } from '../net/protocol'
import { loadDream } from './dreams/load/loadDream'
import { buildHouse } from './house/build'
import { buildMarker } from './markers/builders'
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

  it.each(DREAM_IDS)('%s fits its plot and budget', async (dreamId) => {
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
})

it.each(CATEGORIES)('the %s marker stays tiny', (category) => {
  const { triangles, bounds, finite } = measure((s) => buildMarker(s, category))
  expect(finite).toBe(true)
  expect(triangles).toBeLessThan(250)
  expect(bounds.max.y).toBeLessThan(0.34)
})
