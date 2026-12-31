import { Matrix4, Mesh, MeshBasicMaterial, NoBlending, type Object3D, Quaternion, type Scene, Vector3 } from 'three'
import type { Looking } from '../journey/path'

const back = new Matrix4()
const step = new Matrix4()
const turn = new Quaternion()
const eye = new Vector3()

/**
 * The band, the hoop and the foot stand before the ball on the board, so their shapes are cut out of the picture of the planet that is laid
 * over it. Nothing else can come between: when the planet appears the camera is above the court and nearer to the ball than the dice are.
 */
export function createCutOut(planet: Scene, covers: readonly Mesh[], metresInUnit: number) {
  const nothing = new MeshBasicMaterial({ color: 0, transparent: true, opacity: 0, blending: NoBlending })
  const holes = covers.map(cover => {
    const hole = new Mesh(cover.geometry, nothing)
    hole.matrixAutoUpdate = hole.frustumCulled = false
    hole.renderOrder = -1
    planet.add(hole)
    return { hole, cover }
  })
  return {
    holes: holes.map(({ hole }): Object3D => hole),
    hide() { for (const { hole } of holes) hole.visible = false },
    /** Puts them where they stand about the place: from the space of the board into that of the planet, which is drawn in units of the way left. */
    fit({ left, site, eye: from, world }: Looking) {
      back.makeTranslation(eye.copy(from).divideScalar(left))
      back.multiply(step.makeScale(metresInUnit / left, metresInUnit / left, metresInUnit / left))
      back.multiply(step.makeRotationFromQuaternion(turn.copy(site).invert()))
      back.multiply(step.makeTranslation(eye.copy(world.eye).negate()))
      for (const { hole, cover } of holes) {
        cover.updateWorldMatrix(true, false)
        hole.visible = true
        hole.geometry = cover.geometry // the globe changes its shapes as the camera comes closer
        hole.matrix.multiplyMatrices(back, cover.matrixWorld)
        hole.matrixWorldNeedsUpdate = true
      }
    },
    dispose() {
      for (const { hole } of holes) hole.removeFromParent()
      nothing.dispose()
    },
  }
}
