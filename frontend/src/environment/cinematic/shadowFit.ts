import { type DirectionalLight, type OrthographicCamera, Vector3 } from 'three'
import { DREAM_PLOTS } from '../../scene/layout'

/** Half the width of a dream's plinth from corner to corner, and the tallest roof on the water. */
const PLINTH = 2.3
const ROOF = 2.7
/** The board with the house behind it, and the ends of the walkways. */
const PAVED = [[-6.6, 5.6], [10.1, 5.6], [-6.6, -10.2], [5.2, -10.2]] as const

/** The outline of everything that stands on the water near the terrace. Aqualot, far beyond, does without. */
const OUTLINE = [
  ...PAVED,
  ...DREAM_PLOTS.flatMap(({ position: [x, , z] }) => [[-1, 0], [1, 0], [0, -1], [0, 1]].map(([a, b]) => [x + a * PLINTH, z + b * PLINTH] as const)),
].flatMap(([x, z]) => [new Vector3(x, -0.1, z), new Vector3(x, ROOF, z)])

/** Sizes and places go in steps, so the shadow's texels keep still while the sun moves a little. */
const STEP = 0.5
const DISTANCE = 40

const UP = new Vector3(0, 1, 0)
const right = new Vector3()
const above = new Vector3()

export interface Fit { half: number; near: number; far: number; middle: Vector3 }

export const createFit = (): Fit => ({ half: 0, near: 0, far: 0, middle: new Vector3() })

/** The least and the most of the outline along one direction. */
function span(along: Vector3): [least: number, most: number] {
  let least = Infinity
  let most = -Infinity
  for (const point of OUTLINE) {
    const at = point.dot(along)
    least = Math.min(least, at)
    most = Math.max(most, at)
  }
  return [least, most]
}

const stepped = (value: number) => Math.ceil(value / STEP) * STEP

/** The smallest square view along a light's direction that holds the whole terrace. */
export function fitTo(from: Vector3, fit: Fit): Fit {
  right.crossVectors(UP, from).normalize()
  above.crossVectors(from, right)
  const [[left, east], [low, high], [back, front]] = [span(right), span(above), span(from)]
  const x = stepped((left + east) / 2)
  const y = stepped((low + high) / 2)
  fit.half = stepped(Math.max(east - x, x - left, high - y, y - low))
  fit.near = DISTANCE - stepped(front)
  fit.far = DISTANCE + stepped(-back)
  fit.middle.set(0, 0, 0).addScaledVector(right, x).addScaledVector(above, y)
  return fit
}

/** How fast a shadow softens with height, in the shadow map's own units, for a light this many radians across. */
export const softness = ({ half, near, far }: Pick<Fit, 'half' | 'near' | 'far'>, across: number) => (Math.tan(across) * (far - near)) / (2 * half)

const fit = createFit()

/** Points a light and its shadow at the terrace, no wider than it has to be. */
export function aimAtTerrace(light: DirectionalLight, from: Vector3, across: number): void {
  const camera: OrthographicCamera = light.shadow.camera
  fitTo(from, fit)
  light.position.copy(from).multiplyScalar(DISTANCE).add(fit.middle)
  light.target.position.copy(fit.middle)
  light.shadow.radius = softness(fit, across)
  if (camera.right === fit.half && camera.near === fit.near && camera.far === fit.far) return
  camera.left = camera.bottom = -fit.half
  camera.right = camera.top = fit.half
  camera.near = fit.near
  camera.far = fit.far
  camera.updateProjectionMatrix()
}
