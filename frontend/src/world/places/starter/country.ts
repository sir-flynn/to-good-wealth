import type { Country } from '../built/kind'

/** Land that stands in for the true one, drawn by hand from what anybody may see: its slope, its water, and how large the neighbours are. */
export const country: Country = {
  height: (x, z) => Math.sin(x / 90) * 1.2 - z / 60,
  houses: [[-70, 20, 14, 10, 9], [64, 34, 16, 11, 10], [-60, -50, 12, 10, 8], [52, -58, 18, 12, 11]],
  trees: Array.from({ length: 60 }, (_, i) => [Math.sin(i * 2.4) * (60 + i * 4), Math.cos(i * 2.4) * (60 + i * 4), 9 + i % 7, 3.4] as const),
  streets: [[7, -300, 52, 300, 46]],
  colour: '#64713f',
}
