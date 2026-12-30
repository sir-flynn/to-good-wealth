import type { GameState } from '../../net/protocol'
import { reportsKey } from '../logic/investing'
import { useSettled } from '../turn/settled'

/** Whether a company has published something since this player last opened the stock market. */
export function useUnread(state: GameState): boolean {
  const read = useSettled(({ market }) => market)
  return read !== reportsKey(state)
}
