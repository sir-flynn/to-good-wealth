import { buildingFor, type Base, type Deal } from './cards'
import { chance, pick } from './chance'
import type { PublicHolding, PublicTown } from './publicTown'
import { BLOCKS, RANKS, blockWeight, rankOf, townWeight, weightOf, type Rank } from './weights'

export const CHARACTERS = ['harbour', 'hill', 'canal', 'garden', 'fishing', 'market'] as const
export type Character = (typeof CHARACTERS)[number]

/** What a town's plan is chosen by goes from 0 up to this. `planName` in plans/index.ts makes a plan of it, from those there were when the game began. */
export const PLANS = 16

export interface Building extends Omit<PublicHolding, 'class' | 'kind'> {
  base: Base
  deal: Deal
  /** From 1 to 6. */
  weight: number
  /** For the walls, the roof and everything else that is a matter of taste. */
  look: number
}

export interface Block {
  /** From 0 to 11. It is always in the same place, and nothing on it depends on any other block. */
  at: number
  /** From 0, a garden, to 6, full of neighbours. */
  weight: number
  /** What grows here when nothing stands here. Never an empty lot. */
  ground: 'orchard' | 'meadow' | 'allotment' | 'boatyard'
  /** What the player owns here, by plot: one, or a second beside it once they have more than twelve. */
  buildings: Building[]
  /** For the neighbours who move in, which are nobody's. */
  look: number
}

export interface Town {
  character: Character
  /** From 0 to 15. */
  plan: number
  look: number
  rank: Rank
  /** What stood here first, and still gives the town its outline. */
  landmark: string
  /** The two or three houses that were here before anybody bought anything. */
  oldHouses: number
  /** Always twelve. */
  blocks: Block[]
  /** What the town has built for itself, in the order it was built. */
  works: string[]
  home: { large: boolean; children: number; look: number }
  /** The hotels in the window of the travel office on the quay, which opens with the first. */
  travelOffice: string[]
}

interface Way { landmarks: string[]; grounds: Block['ground'][]; works: Record<Rank, string[]> }

const WAYS: Record<Character, Way> = {
  harbour: { landmarks: ['windmill', 'keep', 'crane'], grounds: ['boatyard', 'orchard'], works: { hamlet: [], town: ['fish-market'], city: ['quay-tram', 'customs-house'], metropolis: ['harbour-arch'] } },
  hill: { landmarks: ['keep'], grounds: ['orchard', 'meadow'], works: { hamlet: [], town: ['stair-and-terrace'], city: ['funicular'], metropolis: ['domed-hall'] } },
  canal: { landmarks: ['campanile'], grounds: ['allotment', 'orchard'], works: { hamlet: [], town: ['second-bridge'], city: ['arcaded-front'], metropolis: ['galleria'] } },
  garden: { landmarks: ['bandstand', 'glasshouse'], grounds: ['meadow', 'orchard'], works: { hamlet: [], town: ['pump-room'], city: ['crescent', 'garden-tram'], metropolis: ['palm-house'] } },
  fishing: { landmarks: ['lighthouse'], grounds: ['boatyard', 'allotment'], works: { hamlet: [], town: ['net-lofts', 'slipway'], city: ['boat-hall', 'sea-wall'], metropolis: ['lifeboat-pier'] } },
  market: { landmarks: ['hall', 'church'], grounds: ['allotment', 'orchard'], works: { hamlet: [], town: ['covered-market'], city: ['corn-exchange', 'tram-loop'], metropolis: ['guildhall'] } },
}

const inOrder = (words: string[]) => [...words].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))

function describeBuilding(seed: number, holding: PublicHolding): Building {
  const { class: _class, kind: _kind, works, garden, ...rest } = holding
  const { deal, base } = buildingFor(holding)
  return { ...rest, base, deal, weight: weightOf(holding, deal), works: works && { ...works }, garden: inOrder(garden), look: chance(seed, 'building', holding.plot, holding.name) }
}

/**
 * The whole of a player's town, from a number the server draws for the towns alone, the kind of town they were dealt and what everybody
 * can see that they own. That number goes to every browser, so it must never be the one the dice are thrown with, nor come from it. This
 * looks at no clock, no earlier town and nobody's screen, so every browser describes the same one, and somebody who joins late sees
 * what the others do. A change is the difference between two of these.
 */
export function describeTown(seed: number, character: Character, { goodLife, children, holdings, stakes }: PublicTown): Town {
  const way = WAYS[character]
  const choose = (what: string, ...more: number[]) => chance(seed, character, what, ...more)
  const standing = holdings.map((holding) => describeBuilding(seed, holding)).sort((a, b) => a.plot - b.plot)
  const blocks = Array.from({ length: BLOCKS }, (_, at): Block => {
    const buildings = standing.filter(({ plot }) => plot % BLOCKS === at)
    return { at, weight: blockWeight(buildings.map(({ weight }) => weight)), ground: way.grounds[choose('ground', at) % way.grounds.length], buildings, look: choose('block', at) }
  })
  const rank = rankOf(townWeight(blocks.map(({ weight }) => weight), stakes.length))
  return {
    character, plan: choose('plan') % PLANS, look: choose('town'), rank, landmark: pick(way.landmarks, seed, character, 'landmark'), oldHouses: 2 + (choose('old houses') % 2), blocks,
    works: RANKS.slice(0, RANKS.indexOf(rank) + 1).flatMap((each) => way.works[each]),
    home: { large: goodLife, children, look: choose('home') }, travelOffice: inOrder(stakes),
  }
}
