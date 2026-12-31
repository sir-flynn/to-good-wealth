import { type PerspectiveCamera, Quaternion, Vector3 } from 'three'
import { METRES } from '../../src/world/places/place'
import poses from './journey.json'

/** Where the camera is at one point of the last part of the journey, as it was in the mock-up the owner approved. */
export interface Pose {
  /** The share of the whole journey, from the board to the door. */
  share: number
  /** Metres still to go. */
  left: number
  /** Metres on the map, with y up. */
  eye: number[]
  turn: number[]
  fov: number
  /** How far the middle of the picture is moved aside for the panel, as shares of its width and height. */
  shift: number[]
}

export const JOURNEY: Pose[] = poses
export const START = JOURNEY[0].share

/** The pose at a share of the journey, between the two that were written down on either side of it. */
export function poseAt(share: number): Pose {
  const after = Math.max(1, JOURNEY.findIndex((pose) => pose.share >= share))
  const [a, b] = [JOURNEY[after - 1], JOURNEY[after]]
  const t = Math.min(1, Math.max(0, (share - a.share) / (b.share - a.share)))
  const mix = (from: number, to: number) => from + (to - from) * t
  const between = (from: number[], to: number[]) => from.map((value, i) => mix(value, to[i]))
  // the distance left shrinks by the same factor each second, so it is mixed on that scale
  const left = Math.exp(mix(Math.log(a.left), Math.log(b.left)))
  const pace = a.left === b.left ? 0 : (a.left - left) / (a.left - b.left)
  return {
    share, left, eye: a.eye.map((value, i) => value + (b.eye[i] - value) * pace),
    turn: new Quaternion(...a.turn).slerp(new Quaternion(...b.turn), t).toArray(), fov: mix(a.fov, b.fov), shift: between(a.shift, b.shift),
  }
}

export function stand(camera: PerspectiveCamera, { eye, turn, fov, shift }: Pose, [near, far]: [number, number], width: number, height: number) {
  camera.position.copy(new Vector3(...eye).divideScalar(METRES))
  camera.quaternion.set(...(turn as [number, number, number, number]))
  Object.assign(camera, { fov, near, far, aspect: width / height })
  camera.setViewOffset(width, height, shift[0] * width, shift[1] * height, width, height)
  camera.updateMatrixWorld()
}
