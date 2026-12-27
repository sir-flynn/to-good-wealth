import { type Camera, Color, Matrix4, type PerspectiveCamera, Vector3, Vector4 } from 'three'
import { look, uniforms } from '../../../environment/atmosphere'
import { sunShadow } from '../../../environment/cinematic/sunShadow'
import { HOUSE_POSITION, HOUSE_SCALE } from '../../layout'
import { LAMPS } from './hazeShader'

/** Where the house glows most, in its own units, and how strongly. */
const GLOWS = [[-4, 1.2, -1.9, 0.5], [-0.4, 1, -2.4, 0.9], [4.3, 1, -2.2, 0.6], [-1.7, 2.2, -1.8, 0.8]] as const
const BRIGHTNESS = 0.022

/** How thick the air is: barely there on a clear evening, and plain to see in haze and rain. */
export const airDensity = (mist: number, rain: number) => 0.0011 + 0.0055 * mist + 0.0018 * rain

export const createHazeUniforms = () => ({
  sunMap: sunShadow.map, sunMatrix: sunShadow.matrix, toWorld: { value: new Matrix4() }, eye: { value: new Vector3() },
  keyFrom: uniforms.keyFrom, keyColour: { value: new Color() }, horizon: uniforms.horizon,
  lamps: uniforms.lamps, density: { value: 0 },
  /** The sun's or moon's place in the picture, and in z how strongly it throws shafts. */
  sun: { value: new Vector3() }, sunColour: { value: new Color() },
  lampAt: {
    value: GLOWS.slice(0, LAMPS).map(([x, y, z, power]) =>
      new Vector4(HOUSE_POSITION[0] + x * HOUSE_SCALE, HOUSE_POSITION[1] + y * HOUSE_SCALE, HOUSE_POSITION[2] + z * HOUSE_SCALE, power * BRIGHTNESS)),
  },
})

const spot = new Vector3()
const MOONLIGHT = new Color(0.5, 0.52, 0.8)

/** A light in the sky as the lens sees it, fading as it sets and as it leaves the picture. */
function placeInPicture(direction: Vector3, camera: Camera, into: Vector3): number {
  spot.copy(direction).multiplyScalar(1000).add(camera.position)
  const ahead = camera.getWorldDirection(into).dot(direction)
  spot.project(camera)
  into.set(spot.x * 0.5 + 0.5, spot.y * 0.5 + 0.5, 0)
  const outside = Math.max(Math.abs(spot.x), Math.abs(spot.y))
  return ahead <= 0.05 ? 0 : Math.max(0, Math.min(1, (1.7 - outside) / 0.6)) * Math.max(0, Math.min(1, (direction.y + 0.09) / 0.08))
}

export function updateHaze(haze: ReturnType<typeof createHazeUniforms>, camera: PerspectiveCamera): void {
  haze.toWorld.value.copy(camera.matrixWorld)
  haze.eye.value.setFromMatrixPosition(camera.matrixWorld)
  haze.density.value = airDensity(look.mist, look.rain)
  haze.keyColour.value.copy(look.key).multiplyScalar(look.keyPower * (1 - look.overcast * 0.6))
  const clear = 1 - 0.85 * look.overcast
  const { sunDir, moonDir } = uniforms
  const day = sunDir.value.y > -0.09
  const seen = placeInPicture(day ? sunDir.value : moonDir.value, camera, haze.sun.value)
  haze.sunColour.value.copy(day ? look.glow : MOONLIGHT)
  haze.sun.value.z = seen * clear * (day ? 0.5 + 0.5 * look.mist : 0.12 * look.stars)
}
