import { Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { DIE_SIZE, FACES } from './dicePose'
import { buildDie, PIPS } from './dieGeometry'

const die = buildDie()

it('drills as many pips in each side as the side is worth', () => {
  const { position, color } = die.attributes
  const inked = Math.min(...Array.from({ length: color.count }, (_, i) => color.getX(i)))
  const mostInked = (face: Vector3) => {
    let count = 0
    for (let i = 0; i < position.count; i++) {
      const at = new Vector3().fromBufferAttribute(position, i)
      if (color.getX(i) === inked && at.dot(face) > DIE_SIZE * 0.4) count++
    }
    return count
  }
  const onePip = mostInked(FACES[0].normal)
  for (const { value, normal: face } of FACES) {
    expect(PIPS[value]).toHaveLength(value)
    expect(mostInked(face) / onePip).toBe(value)
  }
})

it('is closed all round, with every surface facing the viewer', () => {
  const mesh = new Mesh(die, new MeshBasicMaterial())
  for (const { normal } of FACES) {
    const across = new Vector3(normal.y, normal.z, normal.x)
    // a ray along the very seam between two triangles can slip through, so keep a little to one side
    const aside = new Vector3().crossVectors(normal, across).multiplyScalar(0.0013)
    for (let step = -9; step <= 9; step++) {
      const from = normal.clone().addScaledVector(across, step * DIE_SIZE * 0.05 + 0.0007).add(aside)
      const [hit] = new Raycaster(from, normal.clone().negate()).intersectObject(mesh)
      expect(hit?.distance).toBeLessThan(1 - DIE_SIZE * 0.35)
    }
  }
})
