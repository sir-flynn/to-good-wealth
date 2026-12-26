import { BufferAttribute, BufferGeometry, Vector3 } from 'three'
import type { Finish } from '../../sculpt/finish'
import type { Sculptor } from '../../sculpt/Sculptor'

/** One cross-section: its centre, half its width and half its height. */
export type Ring = readonly [x: number, y: number, z: number, halfWidth: number, halfHeight: number]

interface LoftOptions {
  /** The direction in which widths are measured. */
  across?: Vector3
  /** 2 gives ellipses, larger numbers give squarer sections. */
  squareness?: number
}

/** A smooth skin drawn over cross-sections that follow a spine: bodies, limbs, hulls. */
export function loft(s: Sculptor, rings: readonly Ring[], sides: number, finish: Finish, options: LoftOptions = {}): void {
  const { across = new Vector3(1, 0, 0), squareness = 2 } = options
  const centres = rings.map(([x, y, z]) => new Vector3(x, y, z))
  const positions: number[] = []
  const round = (value: number) => Math.sign(value) * Math.abs(value) ** (2 / squareness)
  rings.forEach(([, , , halfWidth, halfHeight], i) => {
    const along = centres[Math.min(i + 1, rings.length - 1)].clone().sub(centres[Math.max(i - 1, 0)]).normalize()
    const side = across.clone().addScaledVector(along, -across.dot(along)).normalize()
    const up = new Vector3().crossVectors(along, side)
    for (let k = 0; k < sides; k++) {
      const angle = ((k + 0.5) / sides) * Math.PI * 2
      const p = centres[i].clone().addScaledVector(side, halfWidth * round(Math.cos(angle))).addScaledVector(up, halfHeight * round(Math.sin(angle)))
      positions.push(p.x, p.y, p.z)
    }
  })
  positions.push(...centres[0].toArray(), ...centres[rings.length - 1].toArray())

  const index: number[] = []
  const last = (rings.length - 1) * sides
  for (let k = 0; k < sides; k++) {
    const next = (k + 1) % sides
    for (let i = 0; i < last; i += sides) index.push(i + k, i + next, i + sides + next, i + k, i + sides + next, i + sides + k)
    index.push(last + sides, next, k, last + sides + 1, last + k, last + next)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  s.add(geometry, finish)
}
