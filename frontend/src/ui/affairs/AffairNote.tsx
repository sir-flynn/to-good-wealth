import type { Card, Player } from '../../net/protocol'

/** What a card of The Good Life says besides its story: the seller's word, a snag, a repair, the casino's table. Empty until it is built. */
export const AffairNote = (_: { card: Card; me: Player; mine: boolean }) => null
