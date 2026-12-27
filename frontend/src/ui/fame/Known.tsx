import type { GameState } from '../../net/protocol'
import text from '../common/text.module.css'
import { closingNews } from '../logic/fame'

/** What changes for somebody who has just bought their dream. */
export function Known({ state }: { state: GameState }) {
  const player = state.players.find(({ id }) => id === state.turnId)
  if (!player?.fame) return null
  const { name, why, about, reputation } = player.fame
  return (
    <>
      <p className={text.body}><strong>{name}.</strong> {why}</p>
      <p className={text.body}>{about}</p>
      <p className={text.quiet}>Reputation starts at {reputation} out of 100. {closingNews(state)} Then the most points wins.</p>
    </>
  )
}
