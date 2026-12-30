import type { Player } from '../../net/protocol'
import { useGame } from '../../net/store'
import { Button } from '../common/Button'
import text from '../common/text.module.css'
import { incomeLines } from '../logic/balanceSheet'
import { arrivalLines } from '../logic/arrival'
import { Lines, Total } from '../money/Lines'
import { useOpenPanel } from '../panels'

/** On the turn somebody arrives in The Good Life: what came with them, what it pays out here, and what was paid off. */
export function ArrivalSummary({ me }: { me: Player }) {
  const open = useOpenPanel()
  const secret = useGame((game) => game.mine?.arrival)
  if (!me.carried) return null
  return (
    <>
      <section aria-label="What came with you">
        <p className={text.body}>A payday out here is worth a hundred of the old ones:</p>
        <Lines lines={incomeLines(me)} />
        <Total label="Each payday" value={me.outerIncome} />
      </section>
      <Button aria-haspopup="dialog" onClick={() => open('statement')}>See what you own</Button>
      {arrivalLines(me, me.carried).map((line) => <p key={line} className={text.body}>{line}</p>)}
      {secret && <p className={text.body}>{secret}</p>}
    </>
  )
}
