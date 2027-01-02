import { type BufferGeometry, type DirectionalLight, type InstancedMesh, type Material, type Mesh, type Object3D, PerspectiveCamera, Scene } from 'three'
import type { Insets } from '../camera/framing'
import { buildBalcony } from './balcony/build'
import { buildCity } from './city/build'
import { buildGuests } from './guests/build'
import { move } from './guests/life'
import type { DinnerLevel } from './levels'
import type { Sway } from './light/solid'
import type { Shot } from './plan'

/** A page that is busy building still has its turns: no piece of work takes longer than this without one. */
const TURN_MS = 6

/** All that is seen of the evening, in a scene and through a lens of its own. Nothing of the board is touched. */
export class DinnerScene {
  readonly scene = new Scene()
  readonly camera = new PerspectiveCamera(54, 1, 0.5, 60_000)
  readonly uTime = { value: 0 }
  private sway: Sway | null = null

  private constructor(readonly level: DinnerLevel) {
    this.scene.add(this.camera)
  }

  /** Builds it piece by piece. `pause` lets the page have its turn, and throws once nobody wants the evening any more. */
  static async make(level: DinnerLevel, pause: () => Promise<unknown>): Promise<DinnerScene> {
    const made = new DinnerScene(level)
    try {
      let since = performance.now()
      for (const part of [buildCity(level, made.uTime), buildBalcony(level, made.uTime), made.guests()]) {
        for (;;) {
          const { done, value } = part.next()
          if (done) {
            made.scene.add(value)
            break
          }
          if (performance.now() - since < TURN_MS) continue
          await pause()
          since = performance.now()
        }
      }
      made.scene.updateMatrixWorld()
      return made
    } catch (error) {
      made.dispose()
      throw error
    }
  }

  private* guests() {
    const { mesh, sway } = yield* buildGuests(this.level)
    this.sway = sway
    mesh.castShadow = mesh.receiveShadow = true
    return mesh
  }

  /** Moves whoever and whatever moves by itself to one second of the evening. */
  live(seconds: number) {
    this.uTime.value = seconds
    if (this.sway) move(this.sway, seconds, this.level.life)
  }

  /** Moves the lens. What the page covers is left out, and the picture is framed in the rest. */
  look({ eye, at, fov }: Shot, width: number, height: number, cover: Insets | null) {
    const { camera } = this
    camera.position.set(...eye)
    camera.lookAt(...at)
    camera.fov = fov
    camera.aspect = width / height
    if (cover) {
      const [x, y] = [(cover.right - cover.left) / 2, (cover.bottom - cover.top) / 2]
      camera.setViewOffset(width, height, x, y, width, height)
    } else camera.clearViewOffset()
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }

  dispose() {
    this.scene.traverse((thing: Object3D) => {
      const { geometry, material, customDepthMaterial } = thing as Partial<Mesh<BufferGeometry, Material>>
      customDepthMaterial?.dispose()
      geometry?.dispose()
      material?.dispose()
      if ('isInstancedMesh' in thing || 'isLight' in thing) (thing as InstancedMesh | DirectionalLight).dispose()
    })
    this.scene.clear()
  }
}
