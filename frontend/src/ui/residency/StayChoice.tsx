import { money } from '../../net/money'
import type { Abroad, Residency } from '../../net/protocol'
import { Button } from '../common/Button'
import { ButtonRow } from '../common/ButtonRow'
import text from '../common/text.module.css'
import { stayLine } from '../logic/abroad'
import { monthNews, stayToDate } from '../logic/residency'
import type { ActionSender } from '../turn/useAction'

/** How the latest month in a hotel went, and the way out. */
export function StayChoice({ stay, abroad, onStay, act, busy }: ActionSender & { stay: Residency; abroad?: Abroad; onStay: () => void }) {
  return (
    <>
      <p className={text.body}>{monthNews(stay)}</p>
      <p className={text.quiet}>{stayToDate(stay)}</p>
      {abroad?.suite && <p className={text.note}>Each payday here uses {abroad.suite} of your days in Britain. {stayLine(abroad, abroad.suite)}</p>}
      <ButtonRow>
        <Button onClick={onStay}>Stay on, {money(stay.cost)} at your next payday</Button>
        <Button cue="ui-cancel" disabled={busy} onClick={() => act({ type: 'checkout' })}>Leave the hotel, nothing more to pay</Button>
      </ButtonRow>
    </>
  )
}
