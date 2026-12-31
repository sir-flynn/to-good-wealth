import type { Card, GameState, Player } from '../../net/protocol'
import { money } from '../../net/money'
import { shareLoan, shortfall } from '../logic/borrowing'
import { offerCopy } from '../logic/cardCopy'
import { cashNeeded, isDeal } from '../logic/cardMoney'
import type { CardMoves } from '../logic/cardMoves'
import { Tip } from './Tip'
import { useTip } from './useTip'

interface Props { card: Card; state: GameState; me: Player; moves: CardMoves }

/** The first deal says what its buttons do, and the first price out of reach says how to borrow the rest. Both may come on one card. */
export function CardTip({ card, state, me, moves }: Props) {
  const offered = moves.accept === 'offer' && me.ring === 'inner'
  const gap = offered ? shortfall(cashNeeded(card), me, state) : null
  const dealing = useTip('deal', offered && isDeal(card) && !card.haggle, state)
  const lending = useTip('loan', Boolean(gap?.inReach) && card.kind !== 'giving', state)
  if (!dealing && !(lending && gap)) return null
  const { accept, decline } = offerCopy(card, me, state)
  return (
    <Tip>
      {dealing && (
        <p>
          “{accept}” takes the deal{gap ? ', once you have the money' : ''}. “{decline}” is fine too: there will be others.
          {card.offers?.length ? ' “Make an offer” lets you name a lower price.' : ''}
        </p>
      )}
      {lending && gap && (
        <p>
          You are {money(gap.short)} short. The button “Borrow {money(gap.borrow)}” lends you the rest. That
          costs {money(shareLoan(me, gap.borrow).monthly)} every month until you pay the loan back.
        </p>
      )}
    </Tip>
  )
}
