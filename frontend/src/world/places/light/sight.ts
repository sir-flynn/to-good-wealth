import { type Camera, type InstancedMesh, MathUtils, Matrix4, type Mesh, PerspectiveCamera, Vector3 } from 'three'
import type { View } from '../kit/view'

// Trees give way to whoever looks. Close to the lens they always do; and once a hand has left the spots a place was composed for, so do
// those that stand between the camera and what it looks at. Each goes or comes back whole, in a moment, so that no tree is ever left half there.

/** Metres from the edge of a crown to the lens. */
const CLOSE = 4.5
/** The share of half the picture that is kept open, of the way to what is looked at, and how far under the middle a tree's top may stay. */
const [OPEN, DEEP, UNDER] = [0.45, 0.74, 0.3]
/** Shrubs lower than this may stand before a lens. */
const LOW = 2.5
/** One that has gone stays away until it is this much out of the way, or it would come and go at every step. */
const SLACK = 0.06
/** How long one takes to go. */
const TAKES_S = 0.3
/** What growing.ts reads: a tree's red is under this, and each whole one of it on top is a step on its way out. */
export const [RED, STEPS] = [8, 16]

const { clamp, smoothstep } = MathUtils
export interface Crown { x: number; y: number; z: number; high: number; wide: number }
export interface Lens { /** Where the camera is, in metres, and the way from the scene to its own axes. */ at: Vector3; into: Matrix4; /** How wide and how high half its picture is for each metre away. */ half: readonly [number, number]; left: number; /** Whether it has left the spots the place was composed for. */ free: boolean }

const M = new Vector3()
/** Whether a tree stands in the way, and gives way. */
export function inTheWay({ x, y, z, high, wide }: Crown, { at, into, half, left, free }: Lens, slack = 0): boolean {
  if (high < LOW) return false
  const up = clamp(at.y, y, y + high)
  if (Math.hypot(at.x - x, at.y - up, at.z - z) < wide + CLOSE + slack * 10) return true
  if (!free) return false
  const deep = -M.set(x, y + high * 0.55, z).applyMatrix4(into).z
  if (deep <= 0 || deep > left * (DEEP + slack)) return false
  if (Math.abs(M.x) - wide * 0.85 > deep * half[0] * (OPEN + slack)) return false
  return M.set(x, y + high, z).applyMatrix4(into).y > -deep * half[1] * (UNDER + slack)
}

const [LINE, FROM] = [new Vector3(), new Vector3()]
/** Whether a hand has taken the camera away from every spot the place was composed for. On the way there from far off the woods stay whole. */
export function isFree(at: Vector3, left: number, views: readonly View[]): boolean {
  let farthest = 0
  for (const view of views) {
    LINE.copy(view.eye).sub(view.at)
    const long = LINE.length()
    farthest = Math.max(farthest, long)
    FROM.copy(at).sub(view.at)
    const t = clamp(FROM.dot(LINE) / long ** 2, 0.5, 1.3)
    if (FROM.addScaledVector(LINE, -t).length() < long * 0.07) return false
  }
  return left < farthest * 1.6
}

const TREE = new Matrix4()
function crownsOf(mesh: InstancedMesh): Crown[] {
  const { array } = mesh.instanceMatrix
  mesh.updateWorldMatrix(true, false)
  const turned = new Matrix4().extractRotation(mesh.matrixWorld)
  return Array.from({ length: array.length / 16 }, (_, i) => {
    TREE.fromArray(array, i * 16)
    M.setFromMatrixPosition(TREE).applyMatrix4(turned)
    const { elements: e } = TREE
    return { x: M.x, y: M.y, z: M.z, high: Math.hypot(e[4], e[5], e[6]), wide: Math.hypot(e[0], e[1], e[2]) }
  })
}

/** Keeps the trees of a place out of the way of the lens. `metres` is how many go to a unit of the scene. */
export function createThicket(meshes: readonly Mesh[], views: readonly View[], metres: number) {
  const stands = meshes.filter((mesh): mesh is InstancedMesh => 'isInstancedMesh' in mesh && mesh.userData.finish === 'leaves' && (mesh as InstancedMesh).instanceColor !== null).map((mesh) => {
    const crowns = crownsOf(mesh)
    const red = Float32Array.from(crowns, (_, i) => mesh.instanceColor!.array[i * 3])
    return { mesh, crowns, red, gone: new Float32Array(crowns.length) }
  }).filter(({ crowns }) => crowns.some(({ high }) => high >= LOW))
  const [at, into] = [new Vector3(), new Matrix4()]
  return {
    /** Before each picture. `since` is in seconds: with none gone by, everything is at once as it will be. */
    look(camera: Camera, left: number, since: number) {
      if (!(camera instanceof PerspectiveCamera)) return
      at.setFromMatrixPosition(camera.matrixWorld).multiplyScalar(metres)
      into.copy(camera.matrixWorld)
      into.elements[12] *= metres
      into.elements[13] *= metres
      into.elements[14] *= metres
      into.invert()
      const lens: Lens = { at, into, left, half: [1 / camera.projectionMatrix.elements[0], 1 / camera.projectionMatrix.elements[5]], free: isFree(at, left, views) }
      const step = since > 0 ? since / TAKES_S : 1
      for (const { mesh, crowns, red, gone } of stands) {
        let changed = false
        crowns.forEach((crown, i) => {
          const goal = inTheWay(crown, lens, gone[i] > 0.5 ? SLACK : 0) ? 1 : 0
          if (gone[i] === goal) return
          gone[i] = clamp(goal, gone[i] - step, gone[i] + step)
          mesh.instanceColor!.array[i * 3] = red[i] + RED * Math.round(smoothstep(gone[i], 0, 1) * STEPS)
          changed = true
        })
        if (changed) mesh.instanceColor!.needsUpdate = true
      }
    },
  }
}
