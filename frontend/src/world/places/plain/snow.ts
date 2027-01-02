import { type Shape, shapeOf, values } from '../kit/shape'

/** Lays snow on the sloping roofs of a town, which are flat sheets of colour: each is lifted by so many metres, and a white edge runs round under it. */
export function snowed({ attributes: { position, normal, metres, color }, index }: Shape, deep: number): Shape {
  const out = { position: Array.from(position.array), normal: Array.from(normal.array), metres: Array.from(metres.array), color: Array.from(color.array) }
  const all = Array.from(index!)
  const many = out.position.length / 3
  // an edge that two slopes share is a ridge or a hip, and has no side to show
  const at = (n: number) => [0, 1, 2].map((a) => Math.round(position.array[n * 3 + a] * 20)).join()
  const edges = new Map<string, [number, number] | null>()
  for (let i = 0; i < all.length; i += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) {
    const [p, q] = [all[i + a], all[i + b]]
    const key = [at(p), at(q)].sort().join('|')
    edges.set(key, edges.has(key) ? null : [p, q])
  }
  for (let n = 0; n < many; n++) out.position[n * 3 + 1] += deep
  for (const edge of edges.values()) {
    if (!edge) continue
    const [[ax, ay, az], [bx, by, bz]] = edge.map((n) => Array.from(position.array.slice(n * 3, n * 3 + 3)))
    const long = Math.hypot(bx - ax, bz - az) || 1
    const first = out.position.length / 3
    for (const [x, y, z, up] of [[ax, ay, az, 0], [bx, by, bz, 0], [bx, by, bz, deep], [ax, ay, az, deep]]) {
      out.position.push(x, y + up, z)
      out.normal.push(-(bz - az) / long, 0.2, (bx - ax) / long)
      out.metres.push(x + z, y + up)
      out.color.push(...color.array.slice(edge[0] * 3, edge[0] * 3 + 3))
    }
    all.push(first, first + 1, first + 2, first, first + 2, first + 3)
  }
  return shapeOf({ position: values(out.position, 3), normal: values(out.normal, 3), metres: values(out.metres, 2), color: values(out.color, 3) }, all)
}
