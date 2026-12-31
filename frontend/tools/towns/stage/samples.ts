// Towns to look at: the six kinds at every rank, and every card's building in rows.
import { buildingFor, cardTitles } from '../../../src/scene/town/cards'
import { describeTown, type Character, type Town } from '../../../src/scene/town/describe'
import type { PublicHolding } from '../../../src/scene/town/publicTown'
import type { Rank } from '../../../src/scene/town/weights'

export interface Sample {
  character: Character
  /** Which of the drawn ground plans, from 1. */
  plan: number
  rank: Rank
  seed: number
  colour: string
}

const holding = (plot: number, name: string, more: Partial<PublicHolding> = {}): PublicHolding => ({ plot, name, kind: 'property', class: 'flat', stage: 0, level: 0, runDown: false, works: null, garden: [], ...more })

/** What a player might hold, a little at a time: `deals` says how good each is, and the rest is how it is getting on. */
const STORY: [deal: 'small' | 'big' | 'good', more: Partial<PublicHolding>][] = [
  ['small', { garden: ['gnome'] }], ['small', {}], ['big', { stage: 1 }], ['small', { runDown: true }], ['big', { level: 1 }], ['good', { garden: ['fountain'] }],
  ['big', { works: { cheap: false, stopped: false } }], ['small', { level: 2, stage: 1 }], ['big', { stage: 2, level: 1 }], ['good', { level: 2 }], ['big', { level: 2, stage: 1 }], ['good', { stage: 2 }],
]
const COUNT: Record<Rank, number> = { hamlet: 2, town: 5, city: 8, metropolis: 12 }
const STAKES: Record<Rank, string[]> = { hamlet: [], town: ['a'], city: ['a', 'b'], metropolis: ['a', 'b', 'c', 'd'] }

export function sampleTown({ character, plan, rank, seed }: Sample): Town {
  const titles = (deal: string) => cardTitles.filter((name) => buildingFor({ name, class: '', kind: 'property' }).deal === deal)
  const holdings = STORY.slice(0, COUNT[rank]).map(([deal, more], i) => {
    const list = titles(deal)
    return holding((i * 7) % 12, list[(seed * 11 + i * 17) % list.length], more)
  })
  const town = describeTown(seed, character, { goodLife: rank !== 'hamlet', children: rank === 'hamlet' ? 1 : 2, holdings, stakes: STAKES[rank] })
  return { ...town, plan: plan - 1 }
}
