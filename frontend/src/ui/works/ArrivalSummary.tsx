import type { Player } from '../../net/protocol'
import { money } from '../../net/money'
import { useGame } from '../../net/store'
import { Button } from '../common/Button'
import text from '../common/text.module.css'
import { arrivalLines } from '../logic/arrival'
import { incomeLines } from '../logic/balanceSheet'
import { useOpenPanel } from '../panels'
import styles from './ArrivalSummary.module.css'

/** On the turn somebody arrives in The Good Life: what came with them, what it pays out here, and what was paid off. */
export function ArrivalSummary({ me }: { me: Player }) {
  const open = useOpenPanel()
  const secret = useGame((game) => game.mine?.arrival)
  if (!me.carried) return null
  const pays = incomeLines(me)
  const shares = pays.filter(({ value }) => value > 0)
  return (
    <>
      <section aria-label="What came with you" className={styles.came}>
        <p><strong>A payday out here is worth a hundred of the old ones:</strong></p>
        {shares.length > 1 && <div className={styles.bar} aria-hidden="true">{shares.map(({ id, value }) => <span key={id} data-tone={pays.findIndex((line) => line.id === id)} style={{ flexGrow: value }} />)}</div>}
        <dl>
          {pays.map(({ id, label, value }, i) => <div key={id}><dt data-tone={i}>{label}</dt><dd>{money(value)}</dd></div>)}
          <div className={styles.whole}><dt>Each payday</dt><dd>{money(me.outerIncome)}</dd></div>
        </dl>
      </section>
      <Button aria-haspopup="dialog" onClick={() => open('owned')}>See what you own</Button>
      {arrivalLines(me, me.carried).map((line) => <p key={line} className={text.body}>{line}</p>)}
      {secret && <p className={text.body}>{secret}</p>}
    </>
  )
}
