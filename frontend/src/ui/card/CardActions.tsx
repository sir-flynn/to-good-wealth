import type { Card, GameState, Player } from '../../net/protocol'
import { AffairActions } from '../affairs/AffairActions'
import { ApproachChoice } from '../approach/ApproachChoice'
import { LastChoices } from '../closing/LastChoices'
import { Button } from '../common/Button'
import { ButtonRow } from '../common/ButtonRow'
import { CrazeAnswers } from '../craze/CrazeAnswers'
import { Answers } from '../fame/Answers'
import { isAffair } from '../logic/cardMoney'
import type { CardMoves } from '../logic/cardMoves'
import { PricedAnswers } from '../relying/PricedAnswers'
import type { ActionSender } from '../turn/useAction'
import { DreamOffer } from './DreamOffer'
import { Offer } from './Offer'

interface Props extends ActionSender { card: Card; state: GameState; me: Player; moves: CardMoves }

/** The right controls for the card, always ending with one that finishes with it. */
export function CardActions({ card, state, me, moves, act, busy }: Props) {
  const { accept, finish } = moves
  if (!finish) return null
  const shared = { card, state, me, act, busy }
  const done = (
    <Button primary={!accept} cue={accept ? 'ui-cancel' : 'ui-confirm'} disabled={busy} onClick={() => act({ type: 'done' })}>
      {finish}
    </Button>
  )
  if (!accept) return <ButtonRow>{done}</ButtonRow>
  if (accept === 'dream') return <DreamOffer {...shared}>{done}</DreamOffer>
  if (isAffair(card)) return <AffairActions {...shared}>{done}</AffairActions>
  if (card.kind === 'last') return <LastChoices card={card} me={me} act={act} busy={busy}>{done}</LastChoices>
  if (card.craze) return <CrazeAnswers face={card.craze} state={state} me={me} act={act} busy={busy} />
  if (card.publicity?.costs) return <PricedAnswers card={card} costs={card.publicity.costs} me={me} act={act} busy={busy} />
  if (accept === 'answer') return <Answers card={card} act={act} busy={busy} />
  if (card.approach) return <ApproachChoice {...shared} approach={card.approach}>{done}</ApproachChoice>
  return <Offer {...shared}>{done}</Offer>
}
