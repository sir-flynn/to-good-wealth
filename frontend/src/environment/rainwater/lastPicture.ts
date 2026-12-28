import { type Camera, type IUniform, Matrix4, type Texture } from 'three'

/**
 * What the lens saw one frame ago, for puddles to mirror. Only the finest level keeps such a picture; without one the matrix
 * is all noughts, which puts every point of the world outside it.
 */
export const lastPicture = {
  /** The colour of everything in view and, in alpha, how far off it is. */
  uSeen: { value: null } as IUniform<Texture | null>,
  uSeenFrom: { value: new Matrix4() } satisfies IUniform<Matrix4>,
}

export function forgetPicture() {
  lastPicture.uSeen.value = null
  lastPicture.uSeenFrom.value.multiplyScalar(0)
}

export function rememberPicture(picture: Texture, { projectionMatrix, matrixWorldInverse }: Camera) {
  lastPicture.uSeen.value = picture
  lastPicture.uSeenFrom.value.multiplyMatrices(projectionMatrix, matrixWorldInverse)
}

forgetPicture()
