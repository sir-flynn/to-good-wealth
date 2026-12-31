import type { Player } from '../../net/protocol'

/** Something with a building, and only what everybody at the table may know of it. */
export interface PublicHolding {
  /** Where it stands on its owner's street, from 0. */
  plot: number
  kind: 'property' | 'business'
  /** The title of its card. */
  name: string
  class: string
  /** Of a business: 0 a start-up, 1 growing, 2 listed. */
  stage: 0 | 1 | 2
  /** Of a property: 1 done up, 2 extended. */
  level: 0 | 1 | 2
  /** It has seen better days, or something has turned out to be wrong with it. */
  runDown: boolean
  works: { cheap: boolean; stopped: boolean } | null
  /** Ornaments given to its owner, by id. */
  garden: string[]
}

/**
 * All that a town is ever drawn from. It names each thing it takes, one by one, so that nothing else about a player can reach the
 * picture: not their money, their points, their letters, or what a card has yet to tell them.
 */
export interface PublicTown {
  goodLife: boolean
  children: number
  holdings: PublicHolding[]
  /** The hotels they have a stake in, by the id of the place. */
  stakes: string[]
}

const upTo2 = (value = 0) => Math.max(0, Math.min(2, Math.trunc(value))) as 0 | 1 | 2

export function publicTown({ ring, children, holdings }: Pick<Player, 'ring' | 'children' | 'holdings'>): PublicTown {
  return {
    goodLife: ring === 'outer',
    children,
    holdings: holdings.flatMap(({ kind, plot, name, class: sort, stage, level, runDown, snag, works, garden }) =>
      (kind === 'property' || kind === 'business') && plot !== undefined
        ? [{
            plot, kind, name, class: sort, stage: upTo2(stage), level: upTo2(level), runDown: Boolean(runDown || snag),
            works: works ? { cheap: Boolean(works.cheap), stopped: Boolean(works.stopped) } : null, garden: [...(garden ?? [])],
          }]
        : []),
    stakes: holdings.flatMap(({ kind, placeId }) => (kind === 'hotel' && placeId ? [placeId] : [])),
  }
}
