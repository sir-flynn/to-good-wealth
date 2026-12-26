import { IcosahedronGeometry, Matrix4, Vector3 } from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Finish } from '../../sculpt/finish'
import { limb } from '../../sculpt/organic'
import { bark } from '../../sculpt/palette'
import type { Random } from '../../sculpt/random'
import type { Sculptor } from '../../sculpt/Sculptor'

const GOLDEN_ANGLE = 2.399

/** A lumpy ball of foliage. */
function clump(s: Sculptor, centre: Vector3, radius: number, detail: number, finish: Finish, random: Random): void {
  const base = new IcosahedronGeometry(radius, detail)
  base.deleteAttribute('normal')
  base.deleteAttribute('uv')
  const geometry = mergeVertices(base)
  const position = geometry.getAttribute('position')
  for (let i = 0; i < position.count; i++) {
    const swell = 0.82 + random() * 0.3
    position.setXYZ(i, position.getX(i) * swell, position.getY(i) * swell * 0.86, position.getZ(i) * swell)
  }
  geometry.computeVertexNormals()
  s.add(geometry, finish, new Matrix4().setPosition(centre))
}

/** A leaf lit as part of the crown it lies on, so it roughens the outline without speckling it. */
function crownLeaf(s: Sculptor, from: Vector3, tip: Vector3, out: Vector3, width: number, finish: Finish): void {
  const along = tip.clone().sub(from)
  const side = new Vector3().crossVectors(out, along).setLength(width / 2)
  const middle = from.clone().addScaledVector(along, 0.45)
  const [a, b, c, d] = [from, middle.clone().sub(side), tip, middle.clone().add(side)].map((p) => s.vertex(p, out, finish))
  s.quad(a, b, c, d)
}

/** A broad park tree: forked limbs, rounded clumps of foliage and loose leaves breaking up their edges. */
export function parkTree(s: Sculptor, root: Vector3, height: number, foliage: Finish, high: boolean, random: Random): void {
  const fork = root.clone().add(new Vector3(0, height * 0.36, 0))
  limb(s, root, fork, height * 0.038, height * 0.026, high ? 7 : 4, bark)
  const clumps = high ? 9 : 5
  const leaves = high ? 40 : 4
  for (let i = 0; i < clumps; i++) {
    const top = i === clumps - 1
    const yaw = i * GOLDEN_ANGLE + random() * 0.5
    const reach = top ? 0 : height * (0.14 + random() * 0.1)
    const rise = top ? 0.46 : 0.12 + 0.28 * (i / clumps)
    const centre = fork.clone().add(new Vector3(Math.sin(yaw) * reach, height * rise, Math.cos(yaw) * reach))
    limb(s, fork, centre, height * 0.018, height * 0.008, 3, bark)
    const radius = height * ((high ? 0.155 : 0.19) + random() * 0.035)
    clump(s, centre, radius, 1, foliage, random)
    for (let k = 0; k < leaves; k++) {
      const up = 1 - 1.7 * random()
      const around = random() * Math.PI * 2
      const flat = Math.sqrt(1 - up * up)
      const out = new Vector3(Math.sin(around) * flat, up * 0.9, Math.cos(around) * flat)
      const from = centre.clone().addScaledVector(out, radius * 0.88)
      const drift = new Vector3(random() - 0.5, random() - 0.5, random() - 0.5).cross(out).multiplyScalar(radius * 1.1)
      crownLeaf(s, from, from.clone().addScaledVector(out, radius * 0.17).add(drift), out, radius * 0.3, foliage)
    }
  }
}
