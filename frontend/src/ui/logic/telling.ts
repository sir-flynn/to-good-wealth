import type { GameState } from '../../net/protocol'

/** The turn of a game on which something was said. */
export interface Told { code: string; turnNo: number }

/** Whether to say something now that is said on one turn of a game, and what to remember. A rematch keeps its code and counts its turns afresh, so an earlier turn than the one remembered is a new game. */
export function tell(told: Told | null, wanted: boolean, { code, turnNo }: Pick<GameState, 'code' | 'turnNo'>): { show: boolean; told: Told | null } {
  const before = told?.code === code && told.turnNo <= turnNo ? told : null
  const show = wanted && (!before || before.turnNo === turnNo)
  return { show, told: show ? { code, turnNo } : before }
}
