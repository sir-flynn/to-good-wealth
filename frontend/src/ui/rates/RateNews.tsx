import { useState } from 'react'
import type { GameState, Player } from '../../net/protocol'
import { Button } from '../common/Button'
import { Dialog } from '../common/Dialog'
import text from '../common/text.module.css'
import { bankOpen } from '../logic/loans'
import { canFix, rateNews } from '../logic/rates'
import { useAction } from '../turn/useAction'
import { InterestRates } from './InterestRates'

/** Speaks up at the start of a turn when rates have moved, a deal has ended or there is one to take. */
export function RateNews({ state, me }: { state: GameState; me: Player }) {
  const [reading, setReading] = useState(false)
  const { act, busy } = useAction()
  const { rates } = state
  if (!rates) return null
  const lines = rateNews(rates, me)
  const offer = canFix(rates, me) && lines.pop() // the part to act on comes first
  return (
    <>
      {offer && <p className={text.note}>{offer}</p>}
      {offer && <Button onClick={() => setReading(true)}>Fix your rate?</Button>}
      {lines.map((line) => <p key={line} className={text.note}>{line}</p>)}
      {reading && (
        <Dialog title="Interest rates" onClose={() => setReading(false)}>
          <InterestRates rates={rates} me={me} canBank={bankOpen(state, me)} act={act} busy={busy} />
        </Dialog>
      )}
    </>
  )
}
