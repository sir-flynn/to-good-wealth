import { describe, expect, it } from 'vitest'
import { coastAt, FURTHEST } from './coast'
import { createShoreGeometry } from './shoreGeometry'

const TURN = Math.PI * 2

describe('the far shore', () => {
  it('closes the circle without a step', () => {
    expect(coastAt(TURN - 1e-6)).toBeCloseTo(coastAt(1e-6), 0)
  })

  it('leaves open water as well as land', () => {
    const coast = Array.from({ length: 360 }, (_, i) => coastAt((i / 360) * TURN))
    expect(coast.filter((distance) => distance >= FURTHEST).length).toBeGreaterThan(30)
    expect(coast.filter((distance) => distance < 800).length).toBeGreaterThan(90)
  })

  it('stays small, finite and well away from the terrace', () => {
    const position = createShoreGeometry().getAttribute('position')
    expect(position.count / 3).toBeLessThan(9000)
    for (let i = 0; i < position.count; i++) {
      const distance = Math.hypot(position.getX(i), position.getZ(i))
      expect(distance).toBeGreaterThan(300)
      expect(Number.isFinite(position.getY(i))).toBe(true)
    }
  })
})
