import { useState } from 'react'
import { money } from '../../net/money'
import type { GameState, Player } from '../../net/protocol'
import { Button } from '../common/Button'
import text from '../common/text.module.css'
import { stakeIn } from '../logic/investing'
import { listOf } from '../logic/words'
import { InvestorReports } from './InvestorReports'

/** A way into the reports from the start of a turn, which is the only time to act on them. */
export function InvestorNews({ state, me }: { state: GameState; me: Player }) {
  const [reading, setReading] = useState(false)
  const companies = state.companies ?? []
  if (me.ring !== 'inner' || companies.length === 0) return null
  const held = companies.filter(({ id }) => stakeIn(me, id)).map(({ name, price }) => `${name} at ${money(price)}`)
  return (
    <>
      {held.length > 0 && <p className={text.quiet}>You hold shares in {listOf(held)}.</p>}
      <Button onClick={() => setReading(true)}>Investor reports</Button>
      {reading && <InvestorReports state={state} me={me} onClose={() => setReading(false)} />}
    </>
  )
}
