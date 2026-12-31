/**
 * Chance that comes out the same in every browser and in Node: whole numbers of 32 bits only, and never a sine or a fraction, which
 * browsers may round differently. Each choice is made from what it is about, so no choice depends on how many were made before it.
 */
export function chance(...from: (number | string)[]): number {
  let mixed = 0x811c9dc5
  for (const part of from) {
    const text = `${typeof part}:${part};`
    for (let i = 0; i < text.length; i++) mixed = Math.imul(mixed ^ text.charCodeAt(i), 0x01000193)
  }
  mixed = Math.imul(mixed ^ (mixed >>> 16), 0x85ebca6b)
  mixed = Math.imul(mixed ^ (mixed >>> 13), 0xc2b2ae35)
  return (mixed ^ (mixed >>> 16)) >>> 0
}

/** One of these. */
export const pick = <T>(among: readonly T[], ...from: (number | string)[]): T => among[chance(...from) % among.length]
