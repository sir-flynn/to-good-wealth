import type { Score, Source } from '../../net/protocol'

export interface PointSource {
  id: Source
  name: string
  /** Rolls off the end of "10 for ...". */
  words: string
  of: (score: Score) => number
  /** Whether what it has brought can be lost again. */
  canFall?: boolean
}

/** What a total is made of, in the order it is counted: first what is theirs for good, and last the name, which nobody can be sure of. */
export const SOURCES: PointSource[] = [
  { id: 'freedom', name: 'Freedom', words: 'leaving The Grind', of: ({ freedom }) => freedom },
  { id: 'dream', name: 'Dream', words: 'the dream', of: ({ dream }) => dream },
  { id: 'comebacks', name: 'Comebacks', words: 'coming back', of: ({ comebacks = 0 }) => comebacks },
  { id: 'lasting', name: 'Built for everybody', words: 'something built for everybody', of: ({ lasting = 0 }) => lasting },
  { id: 'kept', name: 'Business and property', words: 'what they run', of: ({ kept = 0 }) => kept, canFall: true },
  { id: 'quarters', name: 'Quarters', words: 'the quarters they ran', of: ({ quarters = 0 }) => quarters },
  { id: 'reputation', name: 'Name', words: 'a good name', of: ({ reputation }) => reputation, canFall: true },
]

/** Where one player's points came from, without what brought none. A bad name takes some away. */
export const sourcesOf = (score: Score) => SOURCES.map((source) => ({ ...source, points: source.of(score) })).filter(({ points }) => points !== 0)

/** The sources that anybody at the table has points from. */
export const sourcesAmong = (scores: Score[]) => SOURCES.filter(({ of }) => scores.some((score) => of(score) > 0))
