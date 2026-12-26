import { type BufferGeometry, MathUtils, type PerspectiveCamera, Vector3 } from 'three'

const AZIMUTH = 28
const ELEVATION = 17
const LENS = 28
/** How much of the picture the model spans, and how far its middle sits below the picture's. */
const SPAN = 0.94
const DROP = 0.03
const PASSES = 6

/** Points the camera at the model from the same side every time, near enough to fill the picture. */
export function frame(camera: PerspectiveCamera, geometry: BufferGeometry, scale: number): void {
  const back = new Vector3().setFromSphericalCoords(1, MathUtils.degToRad(90 - ELEVATION), MathUtils.degToRad(AZIMUTH))
  const target = new Vector3(0, 0.5, 0)
  const tan = Math.tan(MathUtils.degToRad(LENS / 2))
  const points = geometry.getAttribute('position')
  const point = new Vector3()
  let distance = 10
  camera.fov = LENS
  for (let pass = 0; pass < PASSES; pass++) {
    camera.position.copy(target).addScaledVector(back, distance)
    camera.lookAt(target)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    const low = new Vector3(Infinity, Infinity, 0)
    const high = new Vector3(-Infinity, -Infinity, 0)
    for (let i = 0; i < points.count; i++) {
      point.fromBufferAttribute(points, i).multiplyScalar(scale).project(camera)
      low.min(point)
      high.max(point)
    }
    const move = (axis: 'x' | 'y', column: number, reach: number, offset: number) =>
      target.addScaledVector(new Vector3().setFromMatrixColumn(camera.matrixWorld, column), ((low[axis] + high[axis]) / 2 + offset) * reach * distance)
    move('x', 0, tan * camera.aspect, 0)
    move('y', 1, tan, DROP)
    distance *= Math.max(high.x - low.x, high.y - low.y) / 2 / SPAN
  }
}
