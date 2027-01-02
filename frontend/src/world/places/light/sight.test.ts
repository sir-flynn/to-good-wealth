import { Color, InstancedMesh, Matrix4, PerspectiveCamera, Vector3 } from 'three'
import { expect, it } from 'vitest'
import type { View } from '../kit/view'
import { createThicket, isFree, RED, STEPS } from './sight'

const door: View = { eye: new Vector3(0, 4, 100), at: new Vector3(0, 6, 0), fov: 30 }
/** One tree at a spot, in metres, and a camera that looks at the middle from another. */
function look(tree: Vector3, eye: Vector3, high = 12) {
  const mesh = new InstancedMesh(undefined, undefined, 1)
  mesh.userData.finish = 'leaves'
  mesh.setMatrixAt(0, new Matrix4().makeScale(4, high, 4).setPosition(tree))
  mesh.setColorAt(0, new Color(0.9, 1, 1))
  const camera = new PerspectiveCamera(30, 16 / 9, 0.1, 100)
  camera.position.copy(eye).divideScalar(10)
  camera.lookAt(0, 0.6, 0)
  camera.updateMatrixWorld()
  const thicket = createThicket([mesh], [door], 10)
  const left = eye.distanceTo(door.at)
  return { gone: (since = 0) => {
    thicket.look(camera, left, since)
    return Math.floor(mesh.instanceColor!.getX(0) / RED) / STEPS
  }, red: () => mesh.instanceColor!.getX(0) % RED }
}

it('leaves every tree that the place was composed with, and only takes one away that the lens is in', () => {
  expect(look(new Vector3(0, 0, 50), door.eye).gone()).toBe(0)
  expect(look(new Vector3(3, 0, 97), door.eye).gone()).toBe(1)
  expect(isFree(door.eye, 100, [door])).toBe(false)
})
it('takes away what stands between a camera turned by hand and what it looks at, but nothing beside or behind that, and no shrub', () => {
  const turned = new Vector3(100, 4, 0)
  expect(isFree(turned, 100, [door])).toBe(true)
  const seen = look(new Vector3(50, 0, 0), turned)
  expect(seen.gone()).toBe(1)
  expect(seen.red()).toBeCloseTo(0.9, 3)
  expect(look(new Vector3(50, 0, 24), turned).gone()).toBe(0)
  expect(look(new Vector3(10, 0, 0), turned).gone()).toBe(0)
  expect(look(new Vector3(50, 0, 0), turned, 2).gone()).toBe(0)
  expect(isFree(turned.clone().multiplyScalar(4), 400, [door])).toBe(false)
})
it('lets one go over some pictures, and never leaves it half there', () => {
  const { gone } = look(new Vector3(50, 0, 0), new Vector3(100, 4, 0))
  const first = gone(0.1)
  expect(first).toBeGreaterThan(0)
  expect(first).toBeLessThan(1)
  gone(0.1)
  expect(gone(0.2)).toBe(1)
})
