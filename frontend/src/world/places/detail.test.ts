import { beforeAll, expect, it } from 'vitest'
import { DETAILS, type DetailName, type PlaceDetail, WHOLE } from './detail'
import { testSite } from './fixtures'
import { buildModel } from './gleneagles/model'
import { type Model, trianglesOf } from './kit/parts'

/** Counted on this invented land when the model was the same as the approved one, vertex for vertex, on the real land. Its trees and its finishes have changed since. */
const APPROVED = 178_188
const names = Object.keys(DETAILS) as DetailName[]
const models = {} as Record<DetailName, Model>
beforeAll(() => { for (const name of names) models[name] = buildModel(testSite, DETAILS[name]) })

/** The hotel and its garden, which stand the same whatever the country round them. */
const made = (name: DetailName) => trianglesOf(models[name], ({ frame }) => frame === 'building')
const parts = (name: DetailName, starts: string) => models[name].parts.filter((part) => part.name.startsWith(starts)).map((part) => trianglesOf({ shapes: models[name].shapes, parts: [part] }))

it('draws every triangle of the hotel, its garden and its guests that was approved, from Medium up', () => {
  for (const name of ['medium', 'high', 'ultra'] as const) expect(made(name)).toBe(APPROVED)
})

it('draws far less of it on the smallest screens', () => {
  for (const name of ['phone', 'low'] as const) expect(made(name)).toBeLessThan(APPROVED / 2)
})

it('keeps every window, every lamp and its glow at every level, so that dusk is dusk everywhere', () => {
  for (const name of names) for (const kept of ['stone window', 'dormers window', 'back window', 'lamp glass', 'lantern glass', 'lamp glow', 'lamp light']) {
    expect(parts(name, kept), `${kept} at ${name}`).toEqual(parts('ultra', kept))
  }
})

it('lets nothing give way that may not', () => {
  for (const name of names) {
    const { movingTrees, detailWithin }: PlaceDetail = DETAILS[name]
    expect(movingTrees).toBeGreaterThanOrEqual(0.5)
    expect(detailWithin).toBeGreaterThanOrEqual(400)
    for (const { name: part, spare } of models[name].parts) {
      if (spare === 'wood') expect(part).toMatch(/^trees \w+0$/)
      if (spare === 'detail') expect(part).toMatch(/^(parked cars|coats|legs|heads|cars|flowers|hedge tops)/)
    }
  }
})

it('leaves nothing out at Ultra, and at High only some of the size of its shadows and what Ultra alone carries', () => {
  expect(DETAILS.ultra).toBe(WHOLE)
  expect(DETAILS.high).toEqual({ ...WHOLE, shadows: 2048, pools: 4, mirror: false })
})
