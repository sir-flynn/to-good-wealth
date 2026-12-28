import { Color } from 'three'

/**
 * Procedural surface treatments understood by the solid material's shader. A floodlit surface is plain, but glows in its own
 * colour when the lamps are on; the others glow in lamplight. Leaf and grass are plain, and paving and brick are stone, until
 * the surface is the finest. Snow is always plain, but takes in the rain that would stand on anything else.
 */
export const PATTERN = { plain: 0, stone: 1, timber: 2, water: 3, mirror: 4, floodlit: 5, leaf: 6, grass: 7, paving: 8, brick: 9, snow: 10 } as const

export interface Finish {
  colour: Color
  roughness: number
  metalness: number
  /** How strongly the surface shines when the lamps are fully on. */
  glow: number
  pattern: number
}

export function finish(hex: string, roughness: number, options: Partial<Omit<Finish, 'colour' | 'roughness'>> = {}): Finish {
  return { colour: new Color(hex), roughness, metalness: 0, glow: 0, pattern: PATTERN.plain, ...options }
}
