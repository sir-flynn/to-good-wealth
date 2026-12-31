import type { GameState, Holding, Player } from '../../net/protocol'
import { useGame } from '../../net/store'
import { Dialog } from '../common/Dialog'
import { Section } from '../common/Section'
import text from '../common/text.module.css'
import { aboutOwned, canSell, conditionOf, countedWords, improveName } from '../logic/owning'
import { QuickSale } from './QuickSale'
import { Ways } from './Ways'

interface Props {
  holding: Holding
  state: GameState
  me: Player
  busy: boolean
  onClose: () => void
  onImprove: (option: 0 | 1, cost: number) => void
  onSell: (count: number, brings: number) => void
}

/** What can be done with one thing a player owns. Only what the server has put a price on is here. */
export function HoldingSheet({ holding, state, me, busy, onClose, onImprove, onSell }: Props) {
  const { name, ways = [] } = holding
  const counted = countedWords(state, holding)
  const refused = useGame((game) => game.error) // which is otherwise said on the board, behind this
  return (
    <Dialog title={name} onClose={onClose}>
      {refused && <p role="alert" className={text.note}>{refused}</p>}
      <p className={text.body}>{aboutOwned(state, holding)}.</p>
      {counted && <p className={text.quiet}>{counted}</p>}
      {conditionOf(holding).map((condition) => <p key={condition} className={text.note}>{condition}</p>)}
      {ways.length > 0 && <Section title={improveName(holding)}><Ways holding={holding} ways={ways} state={state} me={me} busy={busy} onTake={onImprove} /></Section>}
      {canSell(holding) && <Section title="Sell it now"><QuickSale holding={holding} state={state} me={me} busy={busy} onSell={onSell} /></Section>}
    </Dialog>
  )
}
