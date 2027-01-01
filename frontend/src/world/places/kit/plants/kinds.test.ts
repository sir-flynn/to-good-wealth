import { expect, it } from 'vitest'
import { grow, type Kind, NATURE } from './kinds'

it.each(Object.keys(NATURE) as Kind[])('grows %s a unit high at every fineness, and finest close by', (kind) => {
  const sizes = (['sketch', 0, 1, 2] as const).map((finesse) => {
    const { attributes: { position }, index } = grow(kind, finesse)
    expect(position.array.every(Number.isFinite)).toBe(true)
    const top = Array.from(position.array).reduce((most, value, i) => (i % 3 === 1 ? Math.max(most, value) : most), 0)
    expect(top).toBeGreaterThan(0.75)
    expect(top).toBeLessThan(1.6) // sprays stand out of a crown
    return (index?.length ?? position.array.length / 3) / 3
  })
  expect(sizes[3]).toBeGreaterThan(sizes[1] * 2)
  expect(sizes[0]).toBeLessThan(60)
  expect(sizes[3]).toBeLessThan(3000)
})
