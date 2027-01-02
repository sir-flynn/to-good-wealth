import type { GameState, Player } from '../../net/protocol'
import { CoverPast } from '../insurance/CoverPast'
import { CoverPolicies } from '../insurance/CoverPolicies'
import { CoverQuote } from '../insurance/CoverQuote'
import { coverOf } from '../logic/insurance'
import type { ActionSender } from '../turn/useAction'
import { Part } from '../table/Pages'
import { Spread } from './Page'

const QUOTE = 'It stands until you roll. Whatever you decide, you will hear later how it turned out.'

interface Props extends ActionSender { state: GameState; me: Player; canBank: boolean }

/** What a player puts by against bad luck. A quote has the first page while it lasts, as it goes when they roll. */
export function Cover({ state, me, canBank, act, busy }: Props) {
  const { quote, past } = coverOf(me)
  const policies = <Part title="Your insurance"><CoverPolicies me={me} canPay={canBank} act={act} busy={busy} /></Part>
  const turnedOut = past.length > 0 && <Part title="How it turned out"><CoverPast past={past} /></Part>
  if (!quote) return <Spread left={policies} right={turnedOut} picture="kind:problem" />
  return (
    <Spread
      left={<Part title="Insurance quote" explain={QUOTE}><CoverQuote quote={quote} me={me} open={state.phase === 'roll' && state.turnId === me.id} act={act} busy={busy} /></Part>}
      right={<>{policies}{turnedOut}</>}
    />
  )
}
