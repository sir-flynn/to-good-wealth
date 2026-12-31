import type { GameState, Player, Row } from '../../net/protocol'
import text from '../common/text.module.css'
import { rowResult } from '../logic/rows'

/** The headline, on the first roll after it, and later what came of it, with what that means for somebody who signed. */
export function RowNews({ state, me, row }: { state: GameState; me: Player; row: Row }) {
  if (row.phase === 'over' && row.came === undefined) return <p className={text.body}>{row.body} {row.title} is over, and you keep what it paid.</p>
  const result = rowResult(state, me.id)
  return (
    <>
      <p className={text.body}><strong className={text.note}>In the papers.</strong> {row.body}</p>
      {me.contract && row.phase === 'papers' && <p className={text.body}>You signed, so expect a notice.</p>}
      {result && <p className={text.body}>{result}</p>}
    </>
  )
}
