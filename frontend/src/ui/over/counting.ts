import type { GameState, Result, Score } from '../../net/protocol'
import { beforeQuarters, type FinalePage } from '../logic/finale'
import { type PointSource, SOURCES } from '../logic/points'

/** The parts that are counted, which somebody has points from or has lost some by. */
export const partsOf = (scores: Score[]): PointSource[] => SOURCES.filter(({ of }) => scores.some((score) => of(score) !== 0))

/** How often a page adds something by itself, and how long it waits each time, with as long again at the end to take it in. */
export function stepsOf(page: FinalePage | undefined, result: Result | undefined): { most: number; each: number } {
  if (page?.kind === 'quarters') return { most: page.opened.length, each: page.ms / (page.opened.length + 2) }
  const parts = page?.kind === 'count' && result ? partsOf(beforeQuarters(result)).length : 0
  return parts > 1 ? { most: parts - 1, each: page!.ms / (parts + 1) } : { most: 0, each: 0 }
}

/** What stands on everybody's place card by then. Nothing before the count, so that nobody reads the end off them. */
export function totalsAt(page: FinalePage, step: number, { result }: Pick<GameState, 'result'>): Map<string, number> | null {
  if (!result || page.kind === 'day' || page.kind === 'suit') return null
  if (page.kind === 'count') {
    const scores = beforeQuarters(result)
    const parts = partsOf(scores).slice(0, step + 1)
    return new Map(scores.map((score) => [score.playerId, parts.reduce((sum, { of }) => sum + of(score), 0)]))
  }
  const table = page.kind === 'quarters' ? page.tables[step] ?? [] : page.kind === 'secret' ? page.after : result.scores
  return new Map(table.map(({ playerId, total }) => [playerId, total]))
}
