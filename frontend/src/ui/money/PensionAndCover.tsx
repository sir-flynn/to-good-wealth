import type { GameState, Player } from '../../net/protocol'
import { Column, Columns } from '../common/Column'
import { CoverPast } from '../insurance/CoverPast'
import { CoverPolicies } from '../insurance/CoverPolicies'
import { CoverQuote } from '../insurance/CoverQuote'
import { coverOf } from '../logic/insurance'
import { bankShut } from '../logic/loans'
import { PensionPlan } from '../pension/PensionPlan'
import type { ActionSender } from '../turn/useAction'

interface Props extends ActionSender { state: GameState; me: Player; canBank: boolean }

const PENSION = 'Money for later. Choose once, and a share of your salary goes in every payday. It cannot buy the things that get you out of The Grind.'

const QUOTE = 'It stands until you roll. Whatever you decide, you will hear later how it turned out.'

/** What a player puts by for later, and against bad luck. */
export function PensionAndCover({ state, me, canBank, act, busy }: Props) {
  const { quote, past } = coverOf(me)
  return (
    <Columns>
      {me.pension && <Column title="Your pension" explain={PENSION}><PensionPlan me={me} pension={me.pension} shut={bankShut(state, me, 'change this')} act={act} busy={busy} /></Column>}
      {quote && <Column title="Insurance quote" explain={QUOTE}><CoverQuote quote={quote} me={me} open={state.phase === 'roll' && state.turnId === me.id} act={act} busy={busy} /></Column>}
      <Column title="Your insurance"><CoverPolicies me={me} canPay={canBank} act={act} busy={busy} /></Column>
      {past.length > 0 && <Column title="How it turned out"><CoverPast past={past} /></Column>}
    </Columns>
  )
}
