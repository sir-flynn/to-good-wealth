import { BoxGeometry, PlaneGeometry, Vector3 } from 'three'
import { mergeVertices, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Span } from '../../sculpt/box'
import type { Finish } from '../../sculpt/finish'
import type { Sculptor } from '../../sculpt/Sculptor'
import { signedNoise } from '../../sculpt/noise'

/** Rolling ground over a rectangle of the plinth. Its edges should run under the ground around it. */
export function ground(
  s: Sculptor, x: Span, z: Span, cells: readonly [number, number], height: (x: number, z: number) => number,
  finish: (x: number, y: number, z: number) => Finish,
): void {
  const plane = new PlaneGeometry(x[1] - x[0], z[1] - z[0], ...cells)
  plane.rotateX(-Math.PI / 2).translate((x[0] + x[1]) / 2, 0, (z[0] + z[1]) / 2)
  const position = plane.getAttribute('position')
  for (let i = 0; i < position.count; i++) position.setY(i, height(position.getX(i), position.getZ(i)))
  plane.computeVertexNormals()
  const normal = plane.getAttribute('normal')
  const read = (i: number) => new Vector3().fromBufferAttribute(position, i)
  const ids = Array.from({ length: position.count }, (_, i) => {
    const p = read(i)
    return s.vertex(p, new Vector3().fromBufferAttribute(normal, i), finish(p.x, p.y, p.z))
  })
  const index = plane.getIndex()
  if (!index) return
  for (let i = 0; i < index.count; i += 3) s.triangle(ids[index.getX(i)], ids[index.getX(i + 1)], ids[index.getX(i + 2)])
}

/** A weathered mass of rock filling a box: cut by level strata and upright clefts, leaning back and rounding off towards the top. */
export function crag(s: Sculptor, x: Span, y: Span, z: Span, cells: readonly [number, number, number], rough: number, finish: Finish): void {
  const size = [x, y, z].map(([from, to]) => to - from) as [number, number, number]
  const block = new BoxGeometry(...size, ...cells)
  block.deleteAttribute('normal')
  block.deleteAttribute('uv')
  const geometry = mergeVertices(block.translate((x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2))
  const position = geometry.getAttribute('position')
  const centre = new Vector3((x[0] + x[1]) / 2, 0, (z[0] + z[1]) / 2)
  for (let i = 0; i < position.count; i++) {
    const p = new Vector3().fromBufferAttribute(position, i)
    const out = p.clone().sub(centre).setY(0).normalize()
    const cleft = signedNoise(p.x * 7, p.y * 1.3, p.z * 7)
    const strata = signedNoise(p.x * 1.5, p.y * 11, p.z * 1.5)
    const climb = (p.y - y[0]) / size[1]
    const push = rough * (cleft + strata * 0.6 - 0.6 - 1.1 * climb ** 3)
    const edge = Math.max(Math.abs(p.x - centre.x) / size[0], Math.abs(p.z - centre.z) / size[2]) * 2
    const top = climb ** 4 * rough * (1.8 * signedNoise(p.x * 5, 9, p.z * 5) - 1.6 * edge ** 4)
    position.setXYZ(i, p.x + out.x * push, Math.max(y[0], p.y + top), p.z + out.z * push)
  }
  s.add(toCreasedNormals(geometry, 0.5), finish)
}
