type Point = readonly [number, number, number]
interface Ball { points: Point[]; faces: Point[] }

const balls: Ball[] = []
const unit = ([x, y, z]: Point): Point => {
  const long = Math.hypot(x, y, z)
  return [x / long, y / long, z / long]
}

/** For a small lamp, which is only ever a point of light: eight faces do. */
export const SPARK: Ball = { points: [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], faces: [[0, 2, 4], [4, 2, 1], [1, 2, 5], [5, 2, 0], [4, 3, 0], [1, 3, 4], [5, 3, 1], [0, 3, 5]] }

/** A ball of twenty faces, or of four times as many for each step finer. */
export function ball(fine: number): Ball {
  if (balls[fine]) return balls[fine]
  if (!fine) {
    const t = (1 + Math.sqrt(5)) / 2
    const points = ([[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]] as Point[]).map(unit)
    const faces: Point[] = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]]
    return (balls[0] = { points, faces })
  }
  const coarse = ball(fine - 1)
  const points = [...coarse.points]
  const halfway = new Map<string, number>()
  const between = (a: number, b: number) => {
    const key = a < b ? `${a},${b}` : `${b},${a}`
    let at = halfway.get(key)
    if (at === undefined) {
      const [p, q] = [points[a], points[b]]
      points.push(unit([p[0] + q[0], p[1] + q[1], p[2] + q[2]]))
      halfway.set(key, (at = points.length - 1))
    }
    return at
  }
  const faces = coarse.faces.flatMap(([a, b, c]): Point[] => {
    const [x, y, z] = [between(a, b), between(b, c), between(c, a)]
    return [[a, x, z], [b, y, x], [c, z, y], [x, y, z]]
  })
  return (balls[fine] = { points, faces })
}
