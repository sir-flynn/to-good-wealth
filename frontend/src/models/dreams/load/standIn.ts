import { Group, Mesh } from 'three'
import type { Preset } from '../../../settings/quality'
import { createSolidMaterial } from '../../materials/solid'
import { modelGeometry } from '../../sculpt/model'
import { sideInTheLight } from '../sideInTheLight'
import { buildPlinth } from './plinth'

/**
 * Stands in for the dreams while shaders are prepared: they are fetched later, and one is drawn in more detail once it is looked at, for
 * which it needs a shader that nothing in the scene has yet. Aqualot has one of her own wherever a dream finds its own shade. A shader goes with the last material that uses it, so keep this for as long as the level lasts.
 */
export function dreamStandIn({ detail, distant, surface, shade }: Pick<Preset, 'detail' | 'distant' | 'surface' | 'shade'>) {
  const { solid } = modelGeometry('plinth', 'low', buildPlinth)
  const materials = [...new Set([detail, distant])].flatMap((each) => (shade > 0 ? [false, true] : [false]).map((hers) => {
    const { material } = createSolidMaterial(each, surface, 1, shade)
    if (hers) sideInTheLight(material)
    return material
  }))
  const models = new Group()
  for (const material of materials) models.add(new Mesh(solid, material))
  return { models, dispose: () => materials.forEach((material) => material.dispose()) }
}
