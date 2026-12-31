import type { Epilogue, GameState, Player, Result, Score } from '../../net/protocol'

export type FinalePage =
  | { kind: 'day'; ms: number }
  | { kind: 'loose'; ms: number; end: Result['loose'][number] }
  | { kind: 'years'; ms: number; epilogue: Epilogue }
  | { kind: 'count'; ms: number }
  | { kind: 'winner'; ms: number }

const DAY = 5000
const LOOSE = 4000
const LEFT = 4000 // one line for somebody who had gone
const COUNT = 15_000
const WINNER = 6000
const YEARS = [6000, 10_000] as const // for each player, as the time allows
const FOR_TWO = 45_000
const FOR_SIX = 90_000 // which is also when the server stops waiting

const sum = (all: number[]) => all.reduce((total, one) => total + one, 0)

/** The end of the game a page at a time, in about 45 seconds for two and never more than 90. */
export function finalePages({ result }: Pick<GameState, 'result'>): FinalePage[] {
  if (!result) return []
  const { loose, epilogues } = result
  const stayed = epilogues.filter(({ left }) => !left).length
  const most = Math.min(FOR_SIX, FOR_TWO + ((FOR_SIX - FOR_TWO) / 4) * Math.max(0, epilogues.length - 2))
  const rest = DAY + COUNT + WINNER + loose.length * LOOSE + (epilogues.length - stayed) * LEFT
  const each = Math.min(YEARS[1], Math.max(YEARS[0], (most - rest) / Math.max(1, stayed)))
  const pages: FinalePage[] = [
    { kind: 'day', ms: DAY },
    ...loose.map((end) => ({ kind: 'loose' as const, ms: LOOSE, end })),
    ...epilogues.map((epilogue) => ({ kind: 'years' as const, ms: epilogue.left ? LEFT : each, epilogue })),
    { kind: 'count', ms: COUNT },
    { kind: 'winner', ms: WINNER },
  ]
  const squeeze = Math.min(1, FOR_SIX / sum(pages.map(({ ms }) => ms)))
  return pages.map((page) => ({ ...page, ms: Math.floor(page.ms * squeeze) }))
}

export interface Part { name: string; of: (score: Score) => number }

/** What a total is made of, in the order it is counted. Reputation comes last, since it is the one that nobody can be sure of. */
export const PARTS: Part[] = [
  { name: 'Freedom', of: ({ freedom }) => freedom },
  { name: 'Stamps', of: ({ stamps }) => stamps },
  { name: 'Dreams', of: ({ dream }) => dream },
  { name: 'What you run', of: ({ kept = 0 }) => kept },
  { name: 'What you left behind', of: ({ lasting = 0 }) => lasting },
  { name: 'Comebacks', of: ({ comebacks = 0 }) => comebacks },
  { name: 'Reputation', of: ({ reputation }) => reputation },
]

/** The parts that anybody has any of. */
export const partsOf = (scores: Score[]) => PARTS.filter(({ of }) => scores.some((score) => of(score) > 0))

/** Everybody's points in the order of the seats, which gives nothing away about who is ahead. */
export function bySeat(scores: Score[], players: Player[]): Score[] {
  const seat = ({ playerId }: Score) => players.findIndex(({ id }) => id === playerId)
  return [...scores].sort((a, b) => seat(a) - seat(b))
}

/** Whoever is still being shown the end, whom nothing new starts without. */
export const stillWatching = ({ result, players }: Pick<GameState, 'result' | 'players'>): string[] =>
  players.filter(({ id }) => result?.watching?.includes(id)).map(({ name }) => name)
