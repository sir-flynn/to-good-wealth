import type { GameState } from '../../net/protocol'
import text from '../common/text.module.css'
import { secondTurn } from '../logic/race'
import { useOncePerGame } from '../turn/useOncePerGame'

/** Why somebody is having another turn so soon: in full the first time this player sees it, and then in a few words. */
export function SecondTurn({ state, myId }: { state: GameState; myId: string }) {
  const again = secondTurn(state, myId)
  const explain = useOncePerGame(`tgw-second-turn${state.turnId === myId ? '-mine' : ''}`, again !== null, state)
  if (!again) return null
  return (
    <>
      <p className={text.note}>{again.short}</p>
      {explain && <p className={text.quiet}>{again.why}</p>}
    </>
  )
}
