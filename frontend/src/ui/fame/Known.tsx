import type { GameState } from '../../net/protocol'
import text from '../common/text.module.css'
import { closingNews } from '../logic/fame'

/** What changes once somebody has bought their dream: how the game now ends, for everybody, and then how people see them. */
export function Known({ state, mine }: { state: GameState; mine: boolean }) {
  const player = state.players.find(({ id }) => id === state.turnId)
  if (!player?.fame) return null
  const { name, why, reputation } = player.fame
  return (
    <>
      <p className={text.body}><strong>{closingNews(state)}</strong></p>
      {mine && <p className={text.body}>Your dream counts towards your points, and so does your reputation: {reputation} of 100 to begin with.</p>}
      {mine && <p className={text.quiet}>People know who you are now. {name}: {why.charAt(0).toLowerCase() + why.slice(1)}</p>}
    </>
  )
}
