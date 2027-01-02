import { DirectionalLight, Group, Mesh } from 'three'
import { Sculptor } from '../../../models/sculpt/Sculptor'
import type { Clock } from '../city/materials'
import { glassMaterial } from '../light/glass'
import { solidMaterial } from '../light/solid'
import { SUN } from '../light/air.glsl'
import type { DinnerLevel } from '../levels'
import { chairs } from './chair'
import { cloth } from './cloth'
import { flowers } from './flowers'
import { frame } from './frame'
import { Panes } from './panes'
import { places } from './places'
import { bones, roomsMaterial, skin } from './tower'

/** As bright beside the sky as the sun is at this hour. */
const SUNLIGHT = 7.5
/** The shadows are of the balcony only: this far round its middle. */
const REACH = 6.4

function sunlight({ shadows }: DinnerLevel): DirectionalLight {
  const sun = new DirectionalLight('#ffbf90', SUNLIGHT)
  sun.position.copy(SUN).multiplyScalar(30)
  sun.castShadow = shadows > 0
  if (!sun.castShadow) return sun
  const { shadow } = sun
  shadow.mapSize.set(shadows, shadows)
  Object.assign(shadow.camera, { left: -REACH, right: REACH, top: REACH * 0.75, bottom: -REACH * 0.55, near: 8, far: 46 })
  shadow.bias = -0.0006
  shadow.normalBias = 0.012
  shadow.radius = 2.5
  return sun
}

/** The balcony, the table and the tower behind them, in steps that each take the page a few milliseconds. */
export function* buildBalcony(level: DinnerLevel, uTime: Clock): Generator<void, Group> {
  const all = new Group()
  const solid = solidMaterial()
  const glass = new Panes()
  const put = (part: Mesh, casts = true) => {
    part.castShadow = casts
    part.receiveShadow = true
    all.add(part)
  }
  const [near, small] = [new Sculptor(), new Sculptor()] // what throws a shadow worth drawing, and what is too little to
  frame(near, glass, level.sides)
  yield
  chairs(near, level.sides)
  yield
  yield* places(near, small, glass, level)
  flowers(near, level.fine, level.sides)
  yield
  put(new Mesh(near.build(), solid))
  put(new Mesh(small.build(), solid), false)
  yield
  put(new Mesh(cloth(level.fine), solid))
  yield
  const tower = new Sculptor()
  bones(tower)
  put(new Mesh(tower.build(), solid), false)
  put(new Mesh(skin(), roomsMaterial(uTime)), false)
  const clear = new Mesh(glass.build(), glassMaterial(level.glass))
  clear.renderOrder = 5
  all.add(clear)
  const sun = sunlight(level)
  all.add(sun, sun.target)
  return all
}
