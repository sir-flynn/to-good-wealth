import type { GameState } from '../../net/protocol'
import { rowClock } from '../logic/rows'
import type { OpenPanel } from '../panels'
import { Headline } from '../world/Headline'
import { Pennant } from './Pennant'

/** Always in view while it lasts: the contract that is on offer, or the trouble that came of it. Pressing it says who signed. The box around it is
 * there even when it is empty, or what appears in it would not be read out. */
export function RowLine({ state: { code, row }, open }: { state: GameState; open: OpenPanel }) {
  return (
    <div aria-live="polite">
      {row && <Headline title={row.title} clock={rowClock(row)} on={row.phase === 'papers'} paper="row" news={`${code} ${row.id} ${row.phase}`} sign={<Pennant country={row.here} />} onOpen={() => open('row')} />}
    </div>
  )
}
