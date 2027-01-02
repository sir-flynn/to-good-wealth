import { isFreshStart } from '../../../audio/director/money'
import type { Card, GameState, Player } from '../../../net/protocol'

/** A cost that insurance did not meet in full. */
const hurts = ({ cost = 0, covered = 0 }: Card) => cost > covered

/** Something on a card that has just come up and was never a choice. */
function mishap(card: Card): boolean {
  switch (card.kind) {
    case 'bill': return hurts(card)
    case 'redundancy': return true
    case 'company': return card.effect === 'shrink' || card.effect === 'close' || (card.effect === 'cost' && hurts(card))
    default: return false
  }
}

/** A deal that has just gone wrong: the seller walked away, a large cheque was a mistake, or the stranger was not what they seemed. */
function letDown(before: Card, after: Card): boolean {
  if (after.haggle?.answer === 'gone' && before.haggle?.answer !== 'gone') return true
  if (after.craze?.outcome?.spoiled && !before.craze?.outcome) return true
  const { reveal } = after.approach ?? {}
  return Boolean(reveal?.kind && !before.approach?.reveal && after.taken && reveal.kind !== 'paid') // of somebody else's nobody is told
}

/** Whether things have just gone badly for the player whose turn it is. */
export function hadTrouble(before: GameState, after: GameState, was: Player, now: Player): boolean {
  const { card } = after
  if (isFreshStart(was, now, after)) return true
  if (!card || after.turnId !== now.id) return false
  return before.card?.id === card.id ? letDown(before.card, card) : mishap(card)
}
