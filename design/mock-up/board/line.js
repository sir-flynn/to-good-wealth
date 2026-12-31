// A line on the water measured by distance along it, and straight work bent to follow it.
const lerp = (a, b, t) => a + (b - a) * t

/** Follows points closely enough to look smooth; runs straight on past both ends. */
export function lineThrough(points) {
  const at = [0]
  for (let i = 1; i < points.length; i++) at.push(at[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]))
  const length = at[at.length - 1]
  const tangents = points.map((_, i) => {
    const a = points[Math.max(0, i - 1)]
    const b = points[Math.min(points.length - 1, i + 1)]
    const l = Math.hypot(b[0] - a[0], b[1] - a[1])
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
  })
  function sample(s) {
    if (s <= 0 || s >= length) {
      const i = s <= 0 ? 0 : points.length - 1
      const over = s <= 0 ? s : s - length
      return { x: points[i][0] + tangents[i][0] * over, z: points[i][1] + tangents[i][1] * over, tx: tangents[i][0], tz: tangents[i][1] }
    }
    let low = 0
    let high = at.length - 1
    while (high - low > 1) {
      const middle = (low + high) >> 1
      if (at[middle] <= s) low = middle
      else high = middle
    }
    const t = (s - at[low]) / (at[high] - at[low])
    const tx = lerp(tangents[low][0], tangents[high][0], t)
    const tz = lerp(tangents[low][1], tangents[high][1], t)
    const l = Math.hypot(tx, tz)
    return { x: lerp(points[low][0], points[high][0], t), z: lerp(points[low][1], points[high][1], t), tx: tx / l, tz: tz / l }
  }
  /** The point `a` to the +side of the line; +side is to the left of somebody walking along it with y up. */
  const beside = (s, a) => {
    const { x, z, tx, tz } = sample(s)
    return [x + tz * a, z - tx * a]
  }
  return { length, sample, beside }
}

export function bezier([a, b, c, d], steps = 240) {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps
    const u = 1 - t
    return [0, 1].map(k => u ** 3 * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t ** 3 * d[k])
  })
}

/** Bends a geometry made with x across, y up and z along so that it follows the line. */
export function bend(geometry, line, { spread = () => 1, lift = () => 0 } = {}) {
  const { position, normal } = geometry.attributes
  for (let i = 0; i < position.count; i++) {
    const s = position.getZ(i)
    const { x, z, tx, tz } = line.sample(s)
    const a = position.getX(i) * spread(s)
    position.setXYZ(i, x + tz * a, position.getY(i) + lift(s), z - tx * a)
    const [nx, ny, nz] = [normal.getX(i), normal.getY(i), normal.getZ(i)]
    normal.setXYZ(i, nx * tz + nz * tx, ny, -nx * tx + nz * tz)
  }
  return geometry
}
