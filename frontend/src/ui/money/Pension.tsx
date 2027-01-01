import type { GameState, Player } from '../../net/protocol'
import { bankShut } from '../logic/loans'
import { PensionPlan } from '../pension/PensionPlan'
import type { ActionSender } from '../turn/useAction'
import { Part } from '../table/Pages'
import { Spread } from './Page'

const PENSION = 'Money for later. Choose once, and a share of your salary goes in every payday. It cannot buy the things that get you out of The Grind.'

/** What a player puts by for later. */
export const Pension = ({ state, me, act, busy }: ActionSender & { state: GameState; me: Player }) => me.pension && (
  <Spread picture="kind:property" left={<Part title="Your pension" explain={PENSION}><PensionPlan me={me} pension={me.pension} shut={bankShut(state, me, 'change this')} act={act} busy={busy} /></Part>} />
)
