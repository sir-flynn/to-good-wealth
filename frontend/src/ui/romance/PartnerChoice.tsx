import { money } from '../../net/money'
import type { Partner, Player } from '../../net/protocol'
import { Button } from '../common/Button'
import { ButtonRow } from '../common/ButtonRow'
import text from '../common/text.module.css'
import { suits } from '../logic/fame'
import type { ActionSender } from '../turn/useAction'
import { Noticed } from './Noticed'

/** What this player has noticed about somebody, and whether to marry or part. */
export function PartnerChoice({ me, partner, act, busy }: ActionSender & { me: Player; partner: Partner }) {
  const { name, wedding } = partner
  return (
    <>
      <Noticed partner={partner} />
      {me.style && !me.fame && <p className={text.quiet}>{suits(me.style)}</p>}
      <p className={text.quiet}>Decide now, or roll and see how it goes.</p>
      <ButtonRow>
        <Button disabled={busy || wedding > me.cash} onClick={() => act({ type: 'marry' })}>Marry {name}, {money(wedding)}</Button>
        <Button cue="ui-cancel" disabled={busy} onClick={() => act({ type: 'part' })}>Part, kindly</Button>
      </ButtonRow>
    </>
  )
}
