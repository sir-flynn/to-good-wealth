export const clamp01 = (x: number) => Math.min(1, Math.max(0, x))
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k
export const fract = (x: number) => x - Math.floor(x)

export const smoothstep = (from: number, to: number, x: number) => {
  const k = clamp01((x - from) / (to - from))
  return k * k * (3 - 2 * k)
}

/** Stable 0..1 value for a string (FNV-1a with a final mix), the same in every browser. */
export function hash01(text: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193)
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b)
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35)
  return ((h ^ (h >>> 16)) >>> 0) / 2 ** 32
}
