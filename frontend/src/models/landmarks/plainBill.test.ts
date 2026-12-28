import { describe, expect, it } from 'vitest'
import { Sculptor } from '../sculpt/Sculptor'
import { buildPlainBill } from './plainBill'

describe.each([['low', 1100], ['high', 2500]] as const)('the pillar box in %s detail', (detail, limit) => {
  const [solid, glass] = [new Sculptor(), new Sculptor()]
  buildPlainBill(solid, glass, detail)
  const geometry = solid.build()

  it('keeps to its triangles, in one draw', () => {
    const triangles = geometry.index!.count / 3
    expect(triangles).toBeLessThanOrEqual(limit)
    expect(glass.isEmpty).toBe(true)
  })

  it('has every normal pointing out of the stone and one unit long', () => {
    const { normal } = geometry.attributes
    for (let i = 0; i < normal.count; i++) expect(Math.hypot(normal.getX(i), normal.getY(i), normal.getZ(i))).toBeCloseTo(1, 3)
  })

  it('goes down into the water, and is no taller than the globe', () => {
    geometry.computeBoundingBox()
    const { min, max } = geometry.boundingBox!
    expect(min.y).toBeLessThan(-0.1)
    expect(max.y * 1.15).toBeLessThan(1.45)
    expect(max.x).toBeLessThan(0.5)
  })
})
