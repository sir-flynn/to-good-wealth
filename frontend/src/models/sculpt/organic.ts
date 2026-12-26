import { CylinderGeometry, IcosahedronGeometry, Matrix4, Quaternion, Vector3 } from 'three'
import { mergeVertices, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Finish } from './finish'
import type { Random } from './random'
import type { Sculptor } from './Sculptor'

const UP = new Vector3(0, 1, 0)

/** A tapered limb between two points. */
export function limb(s: Sculptor, from: Vector3, to: Vector3, r0: number, r1: number, sides: number, finish: Finish): void {
  const along = to.clone().sub(from)
  const length = along.length()
  const turn = new Quaternion().setFromUnitVectors(UP, along.normalize())
  const centre = from.clone().add(to).multiplyScalar(0.5)
  const matrix = new Matrix4().compose(centre, turn, new Vector3(1, 1, 1))
  s.add(new CylinderGeometry(r1, r0, length, sides, 1, true), finish, matrix)
}

/** A single pointed leaf, creased along its spine. */
export function leaf(s: Sculptor, root: Vector3, tip: Vector3, width: number, finish: Finish): void {
  const along = tip.clone().sub(root)
  const side = new Vector3().crossVectors(along, UP)
  if (side.lengthSq() < 1e-8) side.set(1, 0, 0)
  side.setLength(width / 2)
  const normal = new Vector3().crossVectors(side, along).normalize()
  const belly = root.clone().addScaledVector(along, 0.35)
  const left = normal.clone().addScaledVector(side, -0.6 / width).normalize()
  const right = normal.clone().addScaledVector(side, 0.6 / width).normalize()
  const a = s.vertex(root, normal, finish)
  const b = s.vertex(tip, normal, finish)
  s.triangle(a, s.vertex(belly.clone().add(side), right, finish), b)
  s.triangle(a, b, s.vertex(belly.sub(side), left, finish))
}

/** A weathered boulder: a sphere cut flat by a few random planes. Its buried part stops just above y = 0, inside the plinth. */
export function boulder(s: Sculptor, centre: Vector3, size: Vector3, detail: number, finish: Finish, random: Random): void {
  const base = new IcosahedronGeometry(1, detail)
  base.deleteAttribute('normal')
  base.deleteAttribute('uv')
  const geometry = mergeVertices(base)
  const cuts = Array.from({ length: 12 }, () => ({
    normal: new Vector3(random() - 0.5, random() - 0.4, random() - 0.5).normalize(),
    depth: 0.56 + random() * 0.3,
  }))
  const position = geometry.getAttribute('position')
  const p = new Vector3()
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i)
    for (const { normal, depth } of cuts) {
      const over = p.dot(normal) - depth
      if (over > 0) p.addScaledVector(normal, -over * 0.96)
    }
    position.setXYZ(i, p.x * size.x, Math.max(p.y * size.y, 0.02 - centre.y), p.z * size.z)
  }
  s.add(toCreasedNormals(geometry, 0.45), finish, new Matrix4().makeRotationY(random() * Math.PI * 2).setPosition(centre))
}
