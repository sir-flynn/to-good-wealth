const hash = (i: number, j: number) => {
  let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}
/** Smooth noise, 0 to 1. */
export function noise(x: number, y: number): number {
  const [i, j] = [Math.floor(x), Math.floor(y)]
  const [a, b] = [x - i, y - j]
  const [s, t] = [a * a * (3 - 2 * a), b * b * (3 - 2 * b)]
  return (hash(i, j) * (1 - s) + hash(i + 1, j) * s) * (1 - t) + (hash(i, j + 1) * (1 - s) + hash(i + 1, j + 1) * s) * t
}
/** Sharp crests and round hollows, 0 to 1, in so many sizes. */
export function crests(x: number, y: number, sizes = 4): number {
  let [sum, share, all] = [0, 0.5, 0]
  for (let n = 0; n < sizes; n++) {
    sum += share * (1 - Math.abs(noise(x + n * 17.3, y - n * 9.1) * 2 - 1))
    all += share
    share *= 0.5
    ;[x, y] = [x * 1.7 - y * 1.1, x * 1.1 + y * 1.7]
  }
  return sum / all
}
