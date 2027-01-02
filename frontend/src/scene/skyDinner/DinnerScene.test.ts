import type { EventDispatcher, Mesh } from 'three'
import { expect, it } from 'vitest'
import { DinnerScene } from './DinnerScene'
import { LEVELS } from './levels'

const MOST = { low: 60_000, medium: 170_000, high: 280_000, ultra: 360_000 }

it.each(['low', 'high'] as const)('lets go of everything it has made, and is no heavier than %s allows', async (level) => {
  const made = await DinnerScene.make(LEVELS[level], () => Promise.resolve())
  const things = new Set<EventDispatcher<{ dispose: object }>>()
  let triangles = 0
  made.scene.traverse((thing) => {
    const { geometry, material, customDepthMaterial } = thing as Partial<Mesh>
    for (const each of [geometry, customDepthMaterial, ...[material ?? []].flat()]) if (each) things.add(each as never)
    if (!geometry) return
    const count = (geometry.index?.count ?? geometry.attributes.position.count) / 3 * ('count' in thing ? thing.count as number : 1)
    triangles += count * (thing.castShadow && LEVELS[level].shadows ? 2 : 1)
  })
  expect(things.size).toBeGreaterThan(15)
  expect(triangles).toBeLessThan(MOST[level])
  let gone = 0
  for (const thing of things) thing.addEventListener('dispose', () => { gone++ })
  made.dispose()
  expect(gone).toBeGreaterThanOrEqual(things.size)
  expect(made.scene.children).toHaveLength(0)
})

it('gives up half way once nobody is going any more', async () => {
  let turns = 0
  await expect(DinnerScene.make(LEVELS.low, () => (++turns > 2 ? Promise.reject(new Error('Nobody is going any more')) : Promise.resolve()))).rejects.toThrow('Nobody')
})
