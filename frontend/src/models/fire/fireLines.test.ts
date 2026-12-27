import { Mesh, Raycaster, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { loadDream, type SculptureId } from '../dreams/load/loadDream'
import { buildModel } from '../sculpt/model'
import { FIRE_LINES, type FireLine } from './fireLines'

const LINES = Object.entries(FIRE_LINES) as [SculptureId, FireLine][]
/** How far the flames may stand above the stones without seeming to float, or sink into them. */
const SEAT = 0.02

it.each(LINES)('the flames of %s stand on a bed along their whole length', async (id, { at: [x, y, z], length, height }) => {
  const { solid } = buildModel(await loadDream(id), 'low')
  for (const along of [-0.45, 0, 0.45]) {
    const from = new Vector3(x + along * length, y + height, z)
    const [below] = new Raycaster(from, new Vector3(0, -1, 0)).intersectObject(new Mesh(solid))
    expect(Math.abs(below.point.y - y)).toBeLessThan(SEAT)
  }
})
