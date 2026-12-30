import type { Card, GameState, Player } from '../../net/protocol'
import { MendingNote } from '../affairs/MendingNote'
import { ApproachFacts } from '../approach/ApproachFacts'
import { CardActions } from '../card/CardActions'
import { HardshipNote } from '../card/HardshipNote'
import { PriceLine } from '../card/PriceLine'
import text from '../common/text.module.css'
import { SavedNote } from '../craze/SavedNote'
import { verdict } from '../logic/approach'
import { cardMoves } from '../logic/cardMoves'
import { isFoundOut, SEALS_COPIED, sumsOf } from '../logic/letters'
import { Stage } from '../turn/Stage'
import type { ActionSender } from '../turn/useAction'
import { Letter } from './Letter'

interface Props extends ActionSender { card: Card; state: GameState; me: Player }

/** A card that is a letter from the Ministry, or that says it is. It lies open, with the answers below it. */
export function LetterStage({ card, state, me, act, busy }: Props) {
  const reader = state.players.find(({ id }) => id === state.turnId) ?? me
  const watching = reader.id === me.id ? undefined : reader.name
  const moves = cardMoves(card, state, me)
  const { approach, tax } = card
  const found = isFoundOut(card)
  const { title, body, aside, stamp } = card
  const sheet = <Letter heading="h2" to={reader.name} title={title} body={body} stamp={stamp} sums={sumsOf({ return: card.return })} />
  return (
    <Stage
      whose={watching ? reader : undefined}
      actions={moves.finish && <CardActions card={card} state={state} me={me} moves={moves} act={act} busy={busy} />}
    >
      {approach?.check && !found && <ApproachFacts card={card} approach={approach} watching={watching} />}
      {!tax?.outcome && sheet}
      {!tax?.outcome && aside && <p className={text.body}>{aside}</p>}
      {found && !watching && <p className={text.note}>{verdict(card)}</p>}
      {found && <p className={text.body}>{SEALS_COPIED}</p>}
      {approach && found && <ApproachFacts card={card} approach={approach} watching={watching} />}
      {!found && tax && <MendingNote card={card} mending={tax} owner={reader} watching={watching} />}
      {!tax && <PriceLine card={card} />}
      <SavedNote card={card} legacy={state.legacy} watching={watching} />
      <HardshipNote state={state} myId={me.id} />
      {tax?.outcome && sheet}
    </Stage>
  )
}
