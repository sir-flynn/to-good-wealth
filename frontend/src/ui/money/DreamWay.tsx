import type { GameState, Player } from '../../net/protocol'
import { Explain } from '../common/Explain'
import text from '../common/text.module.css'
import { capital } from '../logic/balanceSheet'
import { dreamAhead, dreamReady, dreamWay, HOW_BOUGHT } from '../logic/dreamRoute'

/** How far a dream is, and how it is bought once there. */
export const DreamWay = ({ state, me }: { state: GameState; me: Player }) => {
  const ready = dreamReady(state, me)
  return (
    <p className={ready ? text.note : text.quiet}>
      {capital(dreamAhead(state, me))}. {dreamWay(me, ready)}
      {!me.reserved && <Explain about="buying a dream">{HOW_BOUGHT}</Explain>}
    </p>
  )
}
