import { describe, expect, it } from 'vitest'
import { Sculptor } from '../sculpt/Sculptor'
import { buildRostrum } from './rostrum'

describe.each([['low', 400], ['high', 800]] as const)('the stage for a speech in %s detail', (detail, limit) => {
  const [solid, glass] = [new Sculptor(), new Sculptor()]
  buildRostrum(solid, glass, detail)
  const geometry = solid.build()

  it('keeps to its triangles, in one draw', () => {
    expect(geometry.index!.count / 3).toBeLessThanOrEqual(limit)
    expect(glass.isEmpty).toBe(true)
  })

  it('goes down into the water, and is narrower than a space and lower than the globe', () => {
    geometry.computeBoundingBox()
    const { min, max } = geometry.boundingBox!
    expect(min.y).toBeLessThan(-0.1)
    expect(max.y).toBeLessThan(1)
    expect(max.x - min.x).toBeLessThan(0.7)
  })
})
