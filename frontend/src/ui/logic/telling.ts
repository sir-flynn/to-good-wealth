import type { GameState } from '../../net/protocol'

/** The turn of a game on which something was said. */
export interface Told { code: string; turnNo: number }

/** Whether to say something now that is said on one turn of a game, and what to remember. A rematch keeps its code and counts its turns afresh, so an earlier turn than the one remembered is a new game. */
export function tell(told: Told | null, wanted: boolean, { code, turnNo }: Pick<GameState, 'code' | 'turnNo'>): { show: boolean; told: Told | null } {
  const before = told?.code === code && told.turnNo <= turnNo ? told : null
  const show = wanted && (!before || before.turnNo === turnNo)
  return { show, told: show ? { code, turnNo } : before }
}

/** The same for any number of things by id. What was told in another game is forgotten, since a rematch may use its ids again. */
export function tellEach(told: Record<string, Told>, ids: string[], game: Pick<GameState, 'code' | 'turnNo'>): { show: string[]; told: Record<string, Told> } {
  const each = [...new Set([...Object.keys(told), ...ids])].map((id) => ({ id, ...tell(told[id] ?? null, ids.includes(id), game) }))
  return {
    show: each.filter(({ show }) => show).map(({ id }) => id),
    told: Object.fromEntries(each.flatMap(({ id, told: now }) => (now ? [[id, now]] : []))),
  }
}
