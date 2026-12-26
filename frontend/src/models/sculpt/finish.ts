import { Color } from 'three'

/**
 * Procedural surface treatments understood by the solid material's shader. A floodlit surface is plain, but glows in its own
 * colour when the lamps are on; the others glow in lamplight.
 */
export const PATTERN = { plain: 0, stone: 1, timber: 2, water: 3, mirror: 4, floodlit: 5 } as const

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
