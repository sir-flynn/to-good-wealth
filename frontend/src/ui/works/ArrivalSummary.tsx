import type { GameState, Player } from '../../net/protocol'
import { Button } from '../common/Button'
import text from '../common/text.module.css'
import { incomeLines } from '../logic/balanceSheet'
import { arrivalLines } from '../logic/arrival'
import { Lines, Total } from '../money/Lines'
import { useOpenPanel } from '../panels'

/** On the turn somebody arrives in The Good Life: what came with them, what it pays out here, and what was paid off. */
export function ArrivalSummary({ state, me }: { state: GameState; me: Player }) {
  const open = useOpenPanel()
  if (!me.carried) return null
  return (
    <>
      <section aria-label="What came with you">
        <p className={text.body}>What you built came with you, and a payday out here is worth a hundred of the old ones. Yours now bring:</p>
        <Lines lines={incomeLines(state, me)} />
        <Total label="Each payday" value={me.outerIncome} />
      </section>
      {arrivalLines(me, me.carried).map((line) => <p key={line} className={text.body}>{line}</p>)}
      <Button aria-haspopup="dialog" onClick={() => open('statement')}>See what you own</Button>
    </>
  )
}
