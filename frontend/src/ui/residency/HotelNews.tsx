import { money } from '../../net/money'
import type { GameState, Player } from '../../net/protocol'
import { Button } from '../common/Button'
import text from '../common/text.module.css'
import { justLeft, monthNews, stayHindsight, stayToDate } from '../logic/residency'
import type { ActionSender } from '../turn/useAction'

interface Props extends ActionSender { state: GameState; me: Player }

/** At the start of a turn: how the latest month in a hotel went, with a way out, or what a stay that has just ended came to. */
export function HotelNews({ state, me, act, busy }: Props) {
  const stay = me.residency
  const past = justLeft(state, me)
  return (
    <>
      {stay && <p className={text.body}>{monthNews(stay)}</p>}
      {stay && stay.months.length > 0 && (
        <>
          <p className={text.quiet}>{stayToDate(stay)} Staying costs {money(stay.cost)} at your next payday.</p>
          <Button cue="ui-cancel" disabled={busy} onClick={() => act({ type: 'checkout' })}>Check out, save {money(stay.cost)} a month</Button>
        </>
      )}
      {past && <p className={text.body}>{stayHindsight(past)}</p>}
      {past?.lesson && <p className={text.quiet}>{past.lesson}</p>}
    </>
  )
}
