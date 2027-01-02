import type { Mesh, MeshStandardMaterial } from 'three'
import { expect, it } from 'vitest'
import { PRESETS } from '../../../settings/quality'
import { createSolidMaterial } from '../../materials/solid'
import { sideInTheLight } from '../sideInTheLight'
import { dreamStandIn } from './standIn'

/** What three tells one shader from another by, as far as a material has a say in it. */
const shaderOf = (material: MeshStandardMaterial) => JSON.stringify([material.customProgramCacheKey(), material.defines, material.side, material.vertexColors])

it.each(Object.entries(PRESETS))('has every shader that a dream may be drawn with on %s, near or far', (_, preset) => {
  const { models } = dreamStandIn(preset)
  const prepared = models.children.map((model) => shaderOf((model as Mesh).material as MeshStandardMaterial))
  for (const near of [true, false]) {
    const { material } = createSolidMaterial(near ? preset.detail : preset.distant, preset.surface, 3, preset.shade)
    expect(prepared).toContain(shaderOf(material))
    sideInTheLight(material) // as Aqualot has it
    expect(prepared).toContain(shaderOf(material))
  }
  expect(new Set(prepared).size).toBe(prepared.length)
})

it('lets go of its materials but not of the plinth, which others use', () => {
  const { models, dispose } = dreamStandIn(PRESETS.medium)
  const freed: string[] = []
  for (const model of models.children as Mesh[]) {
    model.geometry.addEventListener('dispose', () => freed.push('plinth'))
    ;(model.material as MeshStandardMaterial).addEventListener('dispose', () => freed.push('material'))
  }
  dispose()
  expect(freed).toEqual(models.children.map(() => 'material'))
})
