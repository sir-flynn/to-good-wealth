import { useState } from 'react'
import { money } from '../../net/money'
import type { GameState, Player } from '../../net/protocol'
import { Button } from '../common/Button'
import { Dialog } from '../common/Dialog'
import text from '../common/text.module.css'
import { coverHindsight, coverOf, justEnded } from '../logic/insurance'
import type { ActionSender } from '../turn/useAction'
import { InsuranceSection } from './InsuranceSection'

interface Props extends ActionSender { state: GameState; me: Player }

/** At the start of a turn: a quote that is about to lapse, and how cover that has just ended worked out. */
export function InsuranceNews({ state, me, act, busy }: Props) {
  const [reading, setReading] = useState(false)
  const { quote } = coverOf(me)
  return (
    <>
      {quote && (
        <>
          <p className={text.body}>An insurer has a quote for you: {quote.name}, {money(quote.premium)} a month. It stands until you roll.</p>
          <Button onClick={() => setReading(true)}>Read the quote</Button>
        </>
      )}
      {justEnded(state, me).map((cover) => <p key={cover.id} className={text.quiet}>{coverHindsight(cover)}</p>)}
      {reading && (
        <Dialog title="Is it worth covering?" onClose={() => setReading(false)}>
          <InsuranceSection state={state} me={me} act={act} busy={busy} />
        </Dialog>
      )}
    </>
  )
}
