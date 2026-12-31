import { buildingFor, cardTitles } from './cards'
import { chance, pick } from './chance'
import { CHARACTERS, describeTown, type Character } from './describe'
import type { PublicHolding, PublicTown } from './publicTown'

/** Towns by the hundred, for the tests. The same number gives the same town everywhere. */
export function randomTown(seed: number): { character: Character; before: PublicTown } {
  const count = chance(seed, 'how many') % 15
  const holdings = Array.from({ length: count }, (_, i): PublicHolding => {
    const roll = (what: string, sides: number) => chance(seed, what, i) % sides
    return {
      plot: i, name: pick(cardTitles, seed, 'card', i), kind: roll('kind', 2) ? 'property' : 'business', class: 'flat', stage: roll('stage', 3) as 0 | 1 | 2, level: roll('level', 3) as 0 | 1 | 2,
      runDown: roll('run down', 4) === 0, works: roll('works', 4) ? null : { cheap: roll('cheap', 2) === 0, stopped: roll('stopped', 2) === 0 }, garden: roll('garden', 5) ? [] : ['gnome', 'arch'],
    }
  }).filter(({ plot }) => chance(seed, 'sold', plot) % 4 > 0)
  return { character: pick(CHARACTERS, seed, 'character'), before: { goodLife: chance(seed, 'ring') % 2 === 0, children: chance(seed, 'children') % 4, holdings, stakes: ['ritz', 'chapel', 'bay'].slice(chance(seed, 'stakes') % 4) } }
}

export const inverted = <T>(list: T[]): T[] => [...list].reverse()

/** One number for a great many towns, to compare engines by. */
export const manyTowns = (count: number) =>
  chance(...Array.from({ length: count }, (_, seed) => {
    const { character, before } = randomTown(seed)
    return JSON.stringify(describeTown(chance(seed, 'game'), character, before))
  }))

/** The most there could be to draw: every block full of the larger deals, all done up, with gifts in every garden and builders on three. */
export function fullTown(seed: number): PublicTown {
  const large = cardTitles.filter((name) => buildingFor({ name, class: '', kind: 'property' }).deal !== 'small')
  return {
    goodLife: true, children: 3, stakes: ['ritz', 'chapel', 'bay', 'moor'],
    holdings: Array.from({ length: 12 }, (_, plot): PublicHolding => ({
      plot, name: pick(large, seed, 'large', plot), kind: 'property', class: 'flat', level: 2, stage: (plot % 3) as 0 | 1 | 2, runDown: plot % 5 === 4,
      works: plot % 4 === 1 ? { cheap: false, stopped: false } : null, garden: ['gnome', 'arch', 'fountain'],
    })),
  }
}
