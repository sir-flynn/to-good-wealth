import { DirectionalLight, SpotLight } from 'three'
import { expect, it } from 'vitest'
import { takeTurns } from './takeTurns'

const asked = (light: DirectionalLight | SpotLight) => {
  const wanted = light.shadow.needsUpdate
  light.shadow.needsUpdate = false
  return wanted
}
const drawn = <L extends DirectionalLight | SpotLight>(light: L) => {
  light.shadow.map = {} as typeof light.shadow.map
  return light
}

it('redraws one shadow a frame', () => {
  const lights = [drawn(new DirectionalLight()), drawn(new SpotLight())]
  const turns = [0, 1, 2, 3].map((frame) => {
    takeTurns(frame, lights)
    return lights.map(asked)
  })
  expect(turns).toEqual([[true, false], [false, true], [true, false], [false, true]])
})

it('draws a new shadow at once, and none for a light that is out', () => {
  const [fresh, out] = [new DirectionalLight(), new SpotLight('#fff', 0)]
  takeTurns(1, [fresh, out])
  expect([fresh, out].map(asked)).toEqual([true, false])
})
