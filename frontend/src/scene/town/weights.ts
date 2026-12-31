import type { Deal } from './cards'
import type { PublicHolding } from './publicTown'

/**
 * How a town grows. It goes by what stands in it, never by money, because a price or a payday would make a building jump for no
 * reason anybody could see. No weight is ever shown: the town is not another score.
 */
export const BLOCKS = 12

export type Rank = 'hamlet' | 'town' | 'city' | 'metropolis'
export const RANKS: readonly Rank[] = ['hamlet', 'town', 'city', 'metropolis']

/**
 * The weight at which a town becomes each of these. Provisional: fitted to games between bots under the points race, where nearly
 * everybody ends with a city and about a third with a metropolis. Run the probe again when the rules change.
 */
const FROM: Record<Rank, number> = { hamlet: 0, town: 6, city: 14, metropolis: 30 }

/** Metres to the top of the tallest thing in each. */
export const TALLEST: Record<Rank, number> = { hamlet: 14, town: 20, city: 30, metropolis: 38 }

const DEAL: Record<Deal, number> = { small: 1, big: 2, good: 4 }
const FULL = 6
const STAKES_THAT_COUNT = 4

/** What one thing brings to its block. A good deal was going strong when it was bought, so that adds nothing. */
export function weightOf({ stage, level }: Pick<PublicHolding, 'stage' | 'level'>, deal: Deal): number {
  const growing = stage > 0 && deal !== 'good' ? 1 : 0
  const listed = stage === 2 ? 1 : 0
  return Math.min(FULL, DEAL[deal] + level + growing + listed)
}

/** A block with two things on it is no fuller than full. */
export const blockWeight = (weights: number[]) => Math.min(FULL, weights.reduce((sum, weight) => sum + weight, 0))

/** Hotels stand elsewhere, but having a hand in some makes a town busier. */
export const townWeight = (blocks: number[], stakes: number) => blocks.reduce((sum, weight) => sum + weight, 0) + Math.min(STAKES_THAT_COUNT, stakes)

export const rankOf = (weight: number): Rank => RANKS.findLast((rank) => weight >= FROM[rank])!
