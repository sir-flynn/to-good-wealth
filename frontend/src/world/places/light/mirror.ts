import { Box3, type Camera, Frustum, type Material, MathUtils, Matrix4, type Mesh, PerspectiveCamera, Plane, Vector3, type Scene, type WebGLRenderer } from 'three'
import { LikeScreen } from '../../../scene/stage/likeScreen'
import { targetBytes } from '../../maps/memory'

export { targetBytes } // for a place that draws into something of its own, as its folder may look no farther than this
import { cutAt, ontoPicture } from './clip'

/** What the water needs to know to show the picture in it. Heights in the scene's units. */
export interface Reflection { uMirror: { value: unknown }; uMirrorAt: { value: Matrix4 }; uMirrorY: { value: number } }

const WATERS = ['water', 'pond', 'lagoon']
/** Only water this near the height of the mirror shows it, as the finish has it, and only from nearer than this does anybody see what is in it. In the scene's units. */
const [LEVEL, NEAR] = [0.14, 15]
/** A lake that is nothing but a mirror is seen from farther off than a pond, and then little by little no more, from this share of the way on. */
const [LAKE_NEAR, LEAVES] = [120, 0.7]
/** Of its picture only the strip is drawn that the lake can show, and a little more for the ripples to reach into: a little by the horizon, and much at its foot, where they find the sky over the trees. */
const [SPARE, OVER] = [0.08, 1.45]

export interface Mirror {
  reflection: Reflection
  /** How much of it is to be seen from where the camera is: 1 close to, and 0 where it is no longer drawn. */
  near: { value: number }
  /** On the graphics card. */
  bytes: number
  /** Whether a camera sees any water that would show it. */
  isSeen(meshes: readonly Mesh[], from: Camera): boolean
  draw(gl: WebGLRenderer, scene: Scene, meshes: readonly Mesh[], from: Camera): void
  dispose(): void
}

/** Marks a finish as one that is a true mirror, all of it and at every level, and that shows nothing but this one. Whatever makes the finish keeps the mirror, which goes with the place. */
export function mirrors<T extends Material>(material: T, mirror: Mirror): T {
  material.userData.mirror = mirror
  return material
}
const mirrorOf = (mesh: Mesh) => (mesh.material as Material).userData.mirror as Mirror | undefined

/** The true mirrors among these, each once. */
export const mirrorsIn = (meshes: readonly Mesh[]): Mirror[] => [...new Set(meshes.map(mirrorOf).filter((mirror) => mirror !== undefined))]

/**
 * The place upside down, as still water at one height shows it. Drawn like the screen, so that no shader has to be made again for it.
 * With `lake` it is the mirror of one water alone: see `mirrors`. What such a one leaves out are the parts marked `unmirrored`.
 */
export function createMirror(side: number, y: number, { lake = false } = {}): Mirror {
  const screen = new LikeScreen(side, side / 2)
  if (lake) screen.target.samples = 0 // its ripples soften it anyhow, so the edges need no care
  const camera = new PerspectiveCamera()
  const reflection: Reflection = { uMirror: { value: screen.target.texture }, uMirrorAt: { value: new Matrix4() }, uMirrorY: { value: y } }
  const [eye, ahead, turned] = [new Vector3(), new Vector3(), new Matrix4()]
  const [boxes, frustum, looks] = [new Map<Mesh, Box3>(), new Frustum(), new Matrix4()]
  const reach = lake ? LAKE_NEAR : NEAR
  /** Where a water lies, in the scene. None ever moves. */
  const boxOf = (mesh: Mesh) => {
    const box = boxes.get(mesh) ?? new Box3().setFromObject(mesh)
    boxes.set(mesh, box)
    return box
  }
  const plane = new Plane()

  /** Leaves of the lens only what the lake can show, which is as good as more dots. The lake ends at the horizon, and in the mirror that is its lower edge. */
  function toStrip({ elements: e }: Matrix4, from: PerspectiveCamera): boolean {
    ahead.set(0, 0, -1).transformDirection(from.matrixWorld).setY(0)
    if (ahead.lengthSq() < 1e-6) ahead.set(0, 1, 0)
    ahead.normalize().transformDirection(from.matrixWorldInverse)
    const horizon = ahead.z < -0.05 ? ahead.y / -ahead.z * e[5] : 1
    const foot = Math.max(-1, -horizon - SPARE)
    if (foot >= 1) return false
    const [half, middle] = [(OVER - foot) / 2, (OVER + foot) / 2]
    e[5] /= half
    e[9] = (e[9] + middle) / half
    return true
  }

  const mirror: Mirror = {
    reflection,
    near: { value: 1 },
    bytes: targetBytes(screen.target),
    isSeen(meshes, from) {
      eye.setFromMatrixPosition(from.matrixWorld)
      if (!(from instanceof PerspectiveCamera) || eye.y <= y) return false
      frustum.setFromProjectionMatrix(looks.multiplyMatrices(from.projectionMatrix, from.matrixWorldInverse))
      let away = Infinity
      for (const mesh of meshes) {
        if (!mesh.visible || !(lake ? mirrorOf(mesh) === mirror : WATERS.includes(mesh.userData.finish as string))) continue
        const box = boxOf(mesh)
        if (box.min.y < y + LEVEL && box.max.y > y - LEVEL && frustum.intersectsBox(box)) away = Math.min(away, box.distanceToPoint(eye))
      }
      mirror.near.value = 1 - MathUtils.smoothstep(away, reach * LEAVES, reach)
      return away < reach
    },
    draw(gl, scene, meshes, from) {
      if (!(from instanceof PerspectiveCamera)) return
      eye.setFromMatrixPosition(from.matrixWorld)
      // the water itself, and what is too small or too far off for anybody to miss it between two ripples: people, flowers, the woods
      const hidden = meshes.filter((mesh) => mesh.visible && (lake ? mirrorOf(mesh) === mirror || mesh.userData.unmirrored : WATERS.includes(mesh.userData.finish as string) || mesh.userData.spare !== undefined))
      camera.projectionMatrix.copy(from.projectionMatrix)
      if (lake && !toStrip(camera.projectionMatrix, from)) return
      turned.extractRotation(from.matrixWorld)
      ahead.set(0, 0, -1).applyMatrix4(turned).add(eye)
      ahead.y = 2 * y - ahead.y
      camera.up.set(0, 1, 0).applyMatrix4(turned)
      camera.up.y *= -1
      camera.up.negate()
      camera.position.set(eye.x, 2 * y - eye.y, eye.z)
      camera.lookAt(ahead)
      camera.near = from.near
      camera.far = from.far
      camera.updateMatrixWorld()
      ontoPicture(reflection.uMirrorAt.value, camera.projectionMatrix, camera.matrixWorldInverse)
      // nothing under the water is drawn
      cutAt(camera.projectionMatrix, plane.set(ahead.set(0, 1, 0), -y).applyMatrix4(camera.matrixWorldInverse))
      const before = gl.getRenderTarget()
      for (const mesh of hidden) mesh.visible = false
      try {
        gl.setRenderTarget(screen.target)
        gl.clear()
        gl.render(scene, camera)
      } finally {
        for (const mesh of hidden) mesh.visible = true
        gl.setRenderTarget(before)
      }
    },
    dispose: () => screen.dispose(),
  }
  return mirror
}
