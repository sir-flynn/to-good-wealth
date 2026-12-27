import { money } from '../../net/money'
import type { Residency } from '../../net/protocol'
import { Button } from '../common/Button'
import text from '../common/text.module.css'
import { monthNews, stayToDate } from '../logic/residency'
import type { ActionSender } from '../turn/useAction'

/** How the latest month in a hotel went, and the way out. */
export function StayChoice({ stay, act, busy }: ActionSender & { stay: Residency }) {
  return (
    <>
      <p className={text.body}>{monthNews(stay)}</p>
      <p className={text.quiet}>{stayToDate(stay)} Staying costs {money(stay.cost)} at your next payday.</p>
      <Button cue="ui-cancel" disabled={busy} onClick={() => act({ type: 'checkout' })}>Check out, save {money(stay.cost)} a month</Button>
    </>
  )
}
