import { Box3, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { PIECES } from '../net/protocol'
import type { Detail } from './kit/finishes'
import { sculpt } from './sculpt'

const triangles = (piece: (typeof PIECES)[number], detail: Detail) =>
  sculpt(piece, detail).getAttribute('position').count / 3

describe.each(PIECES)('%s', (piece) => {
  it('stays within its triangle budget and is lighter at low detail', () => {
    const high = triangles(piece, 'high')
    expect(high).toBeLessThan(1500)
    expect(triangles(piece, 'low')).toBeLessThanOrEqual(high)
    expect(triangles(piece, 'finest')).toBeLessThan(8000)
  })

  it('stands on its origin and fits a tile', () => {
    const box = new Box3().setFromArray(sculpt(piece, 'high').getAttribute('position').array)
    const size = box.getSize(new Vector3())
    expect(box.min.y).toBeGreaterThan(-0.015)
    expect(box.min.y).toBeLessThan(0.02)
    expect(Math.max(size.x, size.y, size.z)).toBeLessThan(0.72)
  })

  it.each(['high', 'finest'] as const)('has clean geometry at %s detail', (detail) => {
    const { position, normal } = sculpt(piece, detail).attributes
    expect([...position.array, ...normal.array].every(Number.isFinite)).toBe(true)
  })
})
