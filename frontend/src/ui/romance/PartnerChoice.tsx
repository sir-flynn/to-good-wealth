import { hasDream } from '../../net/hasDream'
import { money } from '../../net/money'
import type { GameState, Partner, Player } from '../../net/protocol'
import { CashCheck } from '../afford/CashCheck'
import { Purchase } from '../afford/Purchase'
import { Button } from '../common/Button'
import text from '../common/text.module.css'
import { suits } from '../logic/fame'
import type { ActionSender } from '../turn/useAction'
import { Noticed } from './Noticed'

/** What this player has noticed about somebody, and whether to marry or part. */
export function PartnerChoice({ state, me, partner, act, busy }: ActionSender & { state: GameState; me: Player; partner: Partner }) {
  const { name, wedding } = partner
  return (
    <>
      <Noticed partner={partner} />
      {me.style && !hasDream(me) && <p className={text.quiet}>{suits(me.style)}</p>}
      {!hasDream(me) && <p className={text.quiet}>After your dream, a husband or wife who is not discreet makes your family a large worry. A discreet one is no trouble at all.</p>}
      <p className={text.quiet}>Decide now, or roll and see how it goes.</p>
      <CashCheck price={wedding} me={me} />
      <Purchase even price={wedding} label={`Marry ${name}, ${money(wedding)}`} onBuy={() => act({ type: 'marry' })} state={state} me={me} act={act} busy={busy}>
        <Button cue="ui-cancel" disabled={busy} onClick={() => act({ type: 'part' })}>Part, kindly</Button>
      </Purchase>
    </>
  )
}
