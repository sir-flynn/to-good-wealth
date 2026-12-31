import { DirectionalLight, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { buildHouse } from '../../models/house/build'
import { buildModel } from '../../models/sculpt/model'
import { HOUSE_POSITION, HOUSE_SCALE } from '../../scene/layout'
import { DAY_KEYS } from '../palette'
import { aimAtTerrace, createFit, fitTo, softness } from './shadowFit'

const inView = (from: Vector3, point: Vector3) => {
  const light = new DirectionalLight()
  aimAtTerrace(light, from, 0.05)
  light.updateMatrixWorld()
  light.target.updateMatrixWorld()
  light.shadow.updateMatrices(light)
  return point.clone().applyMatrix4(light.shadow.matrix)
}

describe('fitTo', () => {
  it('holds the board and the whole house at every hour', () => {
    const { solid } = buildModel(buildHouse, 'low')
    solid.computeBoundingBox()
    const { min, max } = solid.boundingBox!
    const house = [min.x, max.x].flatMap(x => [min.z, max.z].flatMap(z => [0, max.y].map(y => new Vector3(x, y, z).multiplyScalar(HOUSE_SCALE).add(new Vector3(...HOUSE_POSITION)))))
    const points = [new Vector3(-6.4, 0, 5.2), new Vector3(6.4, 0, 5.2), new Vector3(-6.4, 0, -5.2), new Vector3(6.4, 0, -5.2), ...house]
    for (const { keyFrom } of DAY_KEYS)
      for (const point of points) for (const value of inView(keyFrom, point).toArray()) {
        expect(value).toBeGreaterThan(0)
        expect(value).toBeLessThan(1)
      }
  })

  it('wastes little of the shadow map', () => {
    for (const { keyFrom } of DAY_KEYS) expect(fitTo(keyFrom, createFit()).half).toBeLessThan(13)
  })
})

it('softens twice as fast for a light twice as wide', () => {
  const fit = { half: 10, near: 10, far: 50 }
  expect(softness(fit, Math.atan(0.2)) / softness(fit, Math.atan(0.1))).toBeCloseTo(2)
  expect(softness(fit, Math.atan(0.1))).toBeCloseTo(0.2)
})
