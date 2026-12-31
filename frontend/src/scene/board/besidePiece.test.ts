import { describe, expect, it } from 'vitest'
import type { GameState } from '../../net/protocol'
import { RINGS, slot, tileOf } from '../layout'
import { ringCount } from '../spaces'
import { landedAt, sculptureAt } from './besidePiece'

const DISC = 0.125 * 1.3

describe('the small sculpture of a place', () => {
  it('stands in the middle of an empty space', () => {
    expect(sculptureAt({ ring: 'outer', pos: 5 }, 0)).toEqual(tileOf('outer', 5).position)
  })

  it.each([1, 2, 3, 4, 5, 6])('stands within its space, on the outer edge and clear of the middle of each of %d pieces', (pieces) => {
    for (const ring of ['inner', 'outer'] as const) for (let pos = 0; pos < ringCount(ring); pos++) {
      const { position: [x, , z], rotation, out } = tileOf(ring, pos)
      const [atX, , atZ] = sculptureAt({ ring, pos }, pieces)
      const { pitch } = RINGS[ring]
      expect((atX - x) * out[0] + (atZ - z) * out[1]).toBeGreaterThan(pitch * 0.3)
      expect(Math.max(Math.abs(atX - x), Math.abs(atZ - z)) + DISC).toBeLessThanOrEqual(pitch * 0.53)
      for (let i = 0; i < pieces; i++) {
        const { along, across } = slot(i, pieces)
        const [sin, cos] = [Math.sin(rotation), Math.cos(rotation)]
        const away = Math.hypot(atX - x - (sin * along + cos * across) * pitch, atZ - z - (cos * along - sin * across) * pitch)
        expect(away).toBeGreaterThan(DISC)
      }
    }
  })
})

describe('the space somebody has landed on', () => {
  const place = { name: 'Harbour', category: 'harbour' }
  const outer = Array.from({ length: 32 }, (_, pos) => ({ kind: 'visit', ...(pos === 4 && { place }) }))
  const state = (more: object) => ({ phase: 'card', turnId: 'ada', card: { id: 'c' }, inner: [], outer, ...more }) as unknown as GameState
  const marked = { ada: { ring: 'outer', pos: 4 }, bea: { ring: 'outer', pos: 5 } } as const

  it('is shown while their card is up, and at no other time', () => {
    expect(landedAt(state({}), marked, [])).toEqual(marked.ada)
    expect(landedAt(state({ turnId: 'bea' }), marked, [])).toBeNull() // no place there
    expect(landedAt(state({}), marked, ['ada'])).toBeNull()
    expect(landedAt(state({ phase: 'roll', card: undefined }), marked, [])).toBeNull()
    expect(landedAt(state({ turnId: 'gone' }), marked, [])).toBeNull()
    expect(landedAt(null, marked, [])).toBeNull()
  })
})
