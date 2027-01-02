import { expect, it } from 'vitest'
import { Collector, type Part, type Stand } from '../kit/parts'
import { shapeOf, values } from '../kit/shape'
import { arrange } from './arrange'

const shape = () => shapeOf({ position: values([0, 0, 0, 1, 0, 0, 0, 1, 0], 3) })
const stands: Stand[] = Array.from({ length: 400 }, (_, i) => ({ at: [Math.cos(i) * (300 + i), 0, Math.sin(i) * (300 + i)] }))
const about = { name: 'trees', frame: 'map', finish: 'leaves' } as const

function model(more: Partial<Part>) {
  const to = new Collector()
  to.crowd(to.shape('tree', shape), stands, { ...about, ...more })
  return to.model
}
const places = (parts: Part[]) => parts.flatMap(({ crowd }) => Array.from({ length: crowd!.count }, (_, i) => `${crowd!.matrices[i * 16 + 12]} ${crowd!.matrices[i * 16 + 14]}`))

it('cuts a wood into slices without losing a tree', () => {
  const whole = model({ wood: true })
  const { parts } = arrange(whole, [0, 0])
  expect(parts).toHaveLength(8)
  expect(places(parts).sort()).toEqual(places(whole.parts).sort())
})

it('gives each slice a ball that holds its trees and not the whole wood', () => {
  for (const { ball: [x, , z, radius], crowd } of arrange(model({ wood: true }), [0, 0]).parts) {
    for (let i = 0; i < crowd!.count; i++) expect(Math.hypot(crowd!.matrices[i * 16 + 12] - x, crowd!.matrices[i * 16 + 14] - z)).toBeLessThanOrEqual(radius)
    expect(radius).toBeLessThan(500)
  }
})

it('shuffles a wood that may be thinned, so that what is left of it is spread evenly', () => {
  const [first] = arrange(model({ wood: true, spare: 'wood' }), [0, 0]).parts
  const far = Array.from({ length: first.crowd!.count }, (_, i) => Math.hypot(first.crowd!.matrices[i * 16 + 12], first.crowd!.matrices[i * 16 + 14]))
  const mean = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length
  expect(Math.abs(mean(far.slice(0, far.length / 2)) - mean(far))).toBeLessThan(60)
})

it('leaves everything else whole', () => {
  const one = model({})
  expect(arrange(one, [0, 0]).parts).toEqual(one.parts)
})
