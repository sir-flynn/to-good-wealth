import { Box3, type BufferGeometry, Mesh, MeshBasicMaterial, Raycaster, Triangle, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { Sculpture } from '../kit/Sculpture'
import { voltaire } from './voltaire'
import { windhover } from './windhover'

type Tool = 'ball' | 'body' | 'box'

/** Every part a piece makes with one tool, each on its own, with what it was made from. In hundredths of a board unit, as pieces are drawn. */
function partsOf<T extends Tool>(make: (s: Sculpture) => void, tool: T) {
  const parts: { made: Parameters<Sculpture[T]>; shape: BufferGeometry }[] = []
  const whole = new Sculpture('high')
  const draw = whole[tool] as (...made: unknown[]) => void
  Object.assign(whole, { [tool]: (...made: Parameters<Sculpture[T]>) => {
    draw.apply(whole, made)
    const alone = new Sculpture('high')
    ;(alone[tool] as (...made: unknown[]) => void)(...made)
    parts.push({ made, shape: alone.build().scale(100, 100, 100) })
  } })
  make(whole)
  return parts
}

function cornersOf(shape: BufferGeometry) {
  const { position } = shape.attributes
  return Array.from({ length: position.count }, (_, i) => new Vector3().fromBufferAttribute(position, i))
}

describe('the Windhover', () => {
  it('seats her crew clear of the wing, on their benches', () => {
    const wing = partsOf(windhover, 'body').flatMap(({ shape }) => cornersOf(shape))
    const benches = partsOf(windhover, 'box').map(({ shape }) => new Box3().setFromPoints(cornersOf(shape)))
    const crew = partsOf(windhover, 'ball')
    expect(crew).toHaveLength(4)
    for (const { made: [, size, at], shape } of crew) {
      // measured in sizes of the crew member, so that anything nearer than 1 is inside
      const near = (corner: Vector3) => corner.clone().sub(new Vector3(...at)).divide(new Vector3(...size))
      let clear = Infinity
      for (let i = 0; i < wing.length; i += 3) {
        const [a, b, c] = wing.slice(i, i + 3).map(near)
        clear = Math.min(clear, new Triangle(a, b, c).closestPointToPoint(new Vector3(), new Vector3()).length())
      }
      expect(clear).toBeGreaterThan(1.05)
      const seated = new Box3().setFromPoints(cornersOf(shape))
      expect(benches.some(({ min, max }) => max.y > seated.min.y && min.z <= seated.min.z && max.z >= seated.max.z)).toBe(true)
    }
  })
})

describe('the Voltaire', () => {
  it('has her front lights let into the nose, not floating over it', () => {
    const [{ shape: body }] = partsOf(voltaire, 'body')
    const nose = new Mesh(body, new MeshBasicMaterial())
    const lights = partsOf(voltaire, 'box').filter(({ made: [finish, , [, , z]] }) => finish === 'plaster' && z > 0)
    expect(lights).toHaveLength(2)
    for (const { shape } of lights) {
      const box = new Box3().setFromPoints(cornersOf(shape))
      const { x, z } = box.getCenter(new Vector3())
      for (const along of [-3, -1.5, 0, 1.5, 3]) {
        const back = -Math.sign(x) * along * Math.tan(0.32)
        const [top] = new Raycaster(new Vector3(x + along, 50, z + back), new Vector3(0, -1, 0)).intersectObject(nose)
        expect(top?.point.y).toBeGreaterThan(box.min.y)
        expect(top?.point.y).toBeLessThan(box.max.y)
      }
    }
  })
})
