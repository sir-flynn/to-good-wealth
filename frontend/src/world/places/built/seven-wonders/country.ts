import type { Country } from '../kind'

/** Rough hills of bare rock with a valley across them: the front stands on a slope here, as a coarse map has it. */
export const country: Country = {
  height(x, z) {
    const out = x * 0.934 - z * 0.358
    const hills = (Math.sin(x / 83) + Math.sin(z / 61 + x / 140) + Math.sin((x + z) / 37) * 0.5) * 14
    return (out > 0 ? -22 * Math.min(1, out / 50) + Math.min(70, Math.max(0, out - 60) * 0.5) : 21 * Math.min(1, -out / 50) + Math.max(-60, Math.min(0, out + 90) * 0.3)) + hills * Math.min(1, Math.hypot(x, z) / 160)
  },
  houses: [[-330, 60, 9, 7, 4], [-345, 90, 8, 8, 4]],
  trees: Array.from({ length: 40 }, (_, i) => [-380 + Math.sin(i * 2.4) * (30 + i * 3), 90 + Math.cos(i * 2.4) * (30 + i * 3), 3 + i % 3, 1.8] as const),
  colour: '#a87c6c',
}
