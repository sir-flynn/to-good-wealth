/** Smooth value noise over the unit square that tiles without a seam. Fewer rows or columns than the other stretch it. */
export function tilingNoise(columns: number, random: () => number, rows = columns): (x: number, y: number) => number {
  const grid = Float32Array.from({ length: columns * rows }, random)
  const at = (i: number, j: number) => grid[(((i % columns) + columns) % columns) + (((j % rows) + rows) % rows) * columns]
  const ease = (t: number) => t * t * (3 - 2 * t)
  return (x, y) => {
    const px = x * columns
    const py = y * rows
    const i = Math.floor(px)
    const j = Math.floor(py)
    const u = ease(px - i)
    const v = ease(py - j)
    return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v
  }
}
