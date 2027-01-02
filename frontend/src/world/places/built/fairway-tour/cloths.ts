import { shapeOf, values } from '../../kit/shape'

/** A flag that is tied along one side and hangs over its pole's east: for the wind, see its finish. */
export function cloth(wide: number, high: number) {
  const [n, m] = [14, 5]
  const position: number[] = []
  const uv: number[] = []
  const index: number[] = []
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
    position.push(i / n * wide + 0.06, (j / m - 0.5) * high, 0)
    uv.push(i / n, j / m)
    if (i < n && j < m) index.push(...[0, 1, n + 2, 0, n + 2, n + 1].map((d) => j * (n + 1) + i + d))
  }
  return shapeOf({ position: values(position, 3), normal: values(position.map((_, i) => (i % 3 === 2 ? 1 : 0)), 3), uv: values(uv, 2) }, index)
}
