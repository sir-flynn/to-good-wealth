import type { GameState, Player } from '../../net/protocol'
import text from '../common/text.module.css'
import { billWords, contractWords } from '../logic/rows'

/** Beside a player's money: what a contract abroad brings each payday, and what the trouble that came of one still costs. */
export function RowMoney({ state, me }: { state: GameState; me: Player }) {
  const { contract, rowBill } = me
  return (
    <>
      {contract && <p className={text.quiet}>{contract.title}: {contractWords(me, state.row)}</p>}
      {rowBill && <p className={text.note}>{rowBill.title}. {billWords(rowBill)}.</p>}
    </>
  )
}
