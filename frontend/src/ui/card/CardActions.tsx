import type { Card, GameState, Player } from '../../net/protocol'
import { AffairActions } from '../affairs/AffairActions'
import { ApproachChoice } from '../approach/ApproachChoice'
import { LastChoices } from '../closing/LastChoices'
import { Button } from '../common/Button'
import { ButtonRow } from '../common/ButtonRow'
import { CrazeAnswers } from '../craze/CrazeAnswers'
import { Answers } from '../fame/Answers'
import { HaggleOffer } from '../haggling/HaggleOffer'
import { isAffair } from '../logic/cardMoney'
import type { CardMoves } from '../logic/cardMoves'
import { PricedAnswers } from '../relying/PricedAnswers'
import type { ActionSender } from '../turn/useAction'
import { AssetSale } from './AssetSale'
import { DreamOffer } from './DreamOffer'
import { Offer } from './Offer'
import { ShareTrade } from './ShareTrade'

interface Props extends ActionSender { card: Card; state: GameState; me: Player; moves: CardMoves }

/** The right controls for the card, always ending with one that finishes with it. */
export function CardActions({ card, state, me, moves, act, busy }: Props) {
  const { accept, sells, finish } = moves
  if (!finish) return null
  const deciding = accept || sells.length > 0
  const shared = { card, state, me, act, busy }
  const done = (
    <Button primary={!deciding} cue={deciding ? 'ui-cancel' : 'ui-confirm'} disabled={busy} onClick={() => act({ type: 'done' })}>
      {finish}
    </Button>
  )
  if (!deciding) return <ButtonRow>{done}</ButtonRow>
  if (card.kind === 'shares') return <ShareTrade {...shared} canBuy={accept === 'shares'} holding={sells[0]}>{done}</ShareTrade>
  if (sells.length > 0) return <AssetSale {...shared} holdings={sells}>{done}</AssetSale>
  if (accept === 'dream') return <DreamOffer {...shared}>{done}</DreamOffer>
  if (isAffair(card)) return <AffairActions card={card} me={me} act={act} busy={busy}>{done}</AffairActions>
  if (card.kind === 'last') return <LastChoices card={card} me={me} act={act} busy={busy}>{done}</LastChoices>
  if (card.craze) return <CrazeAnswers face={card.craze} state={state} me={me} act={act} busy={busy} />
  if (card.publicity?.costs) return <PricedAnswers card={card} costs={card.publicity.costs} me={me} act={act} busy={busy} />
  if (accept === 'answer') return <Answers card={card} act={act} busy={busy} />
  if (card.offers?.length) return <HaggleOffer {...shared}>{done}</HaggleOffer>
  if (card.approach) return <ApproachChoice {...shared} approach={card.approach}>{done}</ApproachChoice>
  return <Offer {...shared}>{done}</Offer>
}
