import { describe, expect, it } from 'vitest'
import type { Ring } from '../net/protocol'
import { RINGS, slot, tileAt, tileOf } from './layout'
import { ringCount } from './spaces'

describe.each<Ring>(['inner', 'outer'])('%s ring', ring => {
  const n = ringCount(ring)
  const tiles = Array.from({ length: n }, (_, i) => tileOf(ring, i))

  it('has one tile for every space, a pitch apart and closed', () => {
    tiles.forEach((t, i) => {
      const next = tiles[(i + 1) % n].position
      expect(Math.hypot(next[0] - t.position[0], next[2] - t.position[2])).toBeCloseTo(RINGS[ring].pitch)
    })
    expect(new Set(tiles.map(t => t.position.map(v => v.toFixed(3)).join())).size).toBe(n)
  })

  it('faces every tile towards the next', () => {
    tiles.forEach((t, i) => {
      const next = tiles[(i + 1) % n].position
      expect(next[0] - t.position[0]).toBeCloseTo(Math.sin(t.rotation) * RINGS[ring].pitch)
      expect(next[2] - t.position[2]).toBeCloseTo(Math.cos(t.rotation) * RINGS[ring].pitch)
    })
  })

  it('finds each space from a point on it', () => {
    tiles.forEach((t, i) => {
      expect(tileAt(ring, t.position[0] + 0.4, t.position[2] - 0.4)).toBe(i)
    })
  })

  it('finds nothing over the court or the open water', () => {
    expect(tileAt(ring, 0, 0)).toBeNull()
    expect(tileAt(ring, 20, 0)).toBeNull()
  })
})

it('gives up to six pieces on one space their own spot', () => {
  for (let count = 1; count <= 6; count++) {
    const spots = Array.from({ length: count }, (_, i) => slot(i, count))
    expect(new Set(spots.map(s => `${s.along},${s.across}`)).size).toBe(count)
  }
})
