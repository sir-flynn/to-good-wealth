import { IcosahedronGeometry, Vector3 } from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Finish } from '../../sculpt/finish'
import { leaf } from '../../sculpt/organic'
import type { Random } from '../../sculpt/random'
import type { Sculptor } from '../../sculpt/Sculptor'
import { signedNoise } from '../../sculpt/noise'

/** A mass of foliage: a soft lumpy core, flat underneath, with loose leaves breaking its outline. */
export function lumpyFoliage(s: Sculptor, centre: Vector3, size: Vector3, high: boolean, leaves: number, finish: Finish, random: Random, leafSize = (size.x + size.y + size.z) / 3): void {
  const ball = new IcosahedronGeometry(1, high ? 2 : 1)
  ball.deleteAttribute('normal')
  ball.deleteAttribute('uv')
  const geometry = mergeVertices(ball)
  const position = geometry.getAttribute('position')
  const shift = random() * 50
  const skin = (p: Vector3) => p.clone().multiplyScalar(0.84 + 0.36 * signedNoise(p.x * 2.4 + shift, p.y * 2.4, p.z * 2.4)).setY(Math.max(p.y, -0.35)).multiply(size).add(centre)
  for (let i = 0; i < position.count; i++) position.setXYZ(i, ...skin(new Vector3().fromBufferAttribute(position, i)).toArray())
  geometry.computeVertexNormals()
  s.add(geometry, finish)
  for (let i = 0; i < leaves; i++) {
    const [turn, y] = [random() * Math.PI * 2, 1 - 1.3 * random()]
    const flat = Math.sqrt(1 - y * y)
    const out = new Vector3(Math.sin(turn) * flat, y, Math.cos(turn) * flat)
    const root = skin(out.clone().multiplyScalar(0.96))
    const tip = root.clone().addScaledVector(out, leafSize * (0.1 + 0.16 * random())).add(new Vector3(random() - 0.5, random() - 0.35, random() - 0.5).multiplyScalar(leafSize * 0.62))
    leaf(s, root, tip, leafSize * 0.27, finish)
  }
}
