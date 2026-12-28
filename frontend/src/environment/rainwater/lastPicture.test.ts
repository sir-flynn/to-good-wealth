import { PerspectiveCamera, Texture, Vector4 } from 'three'
import { expect, it } from 'vitest'
import { forgetPicture, lastPicture, rememberPicture } from './lastPicture'

const seenAt = () => new Vector4(0, 0, 0, 1).applyMatrix4(lastPicture.uSeenFrom.value)

it('finds a place in the picture from where the lens was when it was taken', () => {
  const camera = new PerspectiveCamera(50, 1, 0.1, 100)
  camera.position.set(0, 0, 5)
  camera.updateMatrixWorld()
  const picture = new Texture()
  rememberPicture(picture, camera)
  camera.position.x = 3
  camera.updateMatrixWorld()
  expect(lastPicture.uSeen.value).toBe(picture)
  expect(seenAt().x).toBeCloseTo(0)
  expect(seenAt().w).toBeCloseTo(5)
})

it('puts everything out of the picture once it is forgotten', () => {
  forgetPicture()
  expect(lastPicture.uSeen.value).toBeNull()
  expect(seenAt().w).toBe(0)
})
