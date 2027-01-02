import type { Level } from '../../settings/levels'

/** What each level draws of the evening. Settled as it is made, so that going down a level meanwhile changes nothing until they are home. */
export interface DinnerLevel {
  /** Houses in the city, in instances. */
  roofs: number
  /** Houses within so many metres have walls round their roofs, and tanks and huts on them. */
  detailed: number
  trees: number
  /** Dots along each side of the shadow map, which is of the balcony only. */
  shadows: 0 | 1024 | 2048 | 4096
  /** The guests are modelled on a grid this fine, in metres: their clothes, and then their heads and hands. */
  cloth: number
  skin: number
  /** Sides of whatever is round. */
  sides: number
  /** How much of a plate, a glass and a flower there is. */
  fine: boolean
  /** One clear sheet; sheen at its edges; the sky in it; and the lamps of the table too. */
  glass: 0 | 1 | 2 | 3
  /** Guests are still, or lean and turn, or raise a glass too. */
  life: 0 | 1 | 2
}

export const LEVELS: Record<Level, DinnerLevel> = {
  low: { roofs: 900, detailed: 520, trees: 60, shadows: 0, cloth: 0.072, skin: 0.03, sides: 8, fine: false, glass: 0, life: 0 },
  medium: { roofs: 2500, detailed: 760, trees: 140, shadows: 1024, cloth: 0.054, skin: 0.022, sides: 12, fine: false, glass: 1, life: 1 },
  high: { roofs: 4500, detailed: 850, trees: 260, shadows: 2048, cloth: 0.045, skin: 0.018, sides: 18, fine: true, glass: 2, life: 2 },
  ultra: { roofs: 6000, detailed: 1150, trees: 340, shadows: 4096, cloth: 0.035, skin: 0.0145, sides: 24, fine: true, glass: 3, life: 2 },
}
