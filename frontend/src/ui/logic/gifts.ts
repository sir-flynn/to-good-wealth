import { ornaments } from '../../../../backend/internal/game/content/gifts.json'
import type { GameState, Gift, GiftKind, Player } from '../../net/protocol'
import { roundsToCome } from './closing'

/** What the server calls each, and what it does for whoever keeps it. */
export const GIFTS: Record<GiftKind, { option: 0 | 1 | 2 | 3; name: string; does: string }> = {
  weekend: { option: 0, name: 'A weekend away', does: 'A passport stamp from a place they have not been.' },
  builder: { option: 1, name: 'Your best builder', does: 'Their next building work cannot overrun.' },
  garden: { option: 2, name: 'Something for the garden', does: 'Does nothing at all, where everybody can see it.' },
  seat: { option: 3, name: 'A seat in your box', does: 'An afternoon at the stadium. The first two you give do your name good.' },
}

export interface Choice { id: string; name: string }

/** "A very large swan" */
const ornamentName = (id?: string) => ornaments.find((ornament) => ornament.id === id)?.name ?? 'Something for the garden'

/** Which one to send, where there is a choice: anywhere they have been that the other has neither been nor been sent to, or an ornament. */
export function choicesOf(kind: GiftKind, me: Player, to: Player): Choice[] {
  if (kind === 'garden') return ornaments
  if (kind === 'builder' || kind === 'seat') return []
  const been = new Set(to.stamps.map(({ name }) => name))
  for (const { answered, place } of to.gifts ?? []) if (!answered && place) been.add(place.name)
  return me.stamps.flatMap(({ name, placeId }) => (placeId && !been.has(name) ? [{ id: placeId, name }] : []))
}

/** Whether the end is too near for a present to change anybody's points, which the server holds to as well. */
export const tooLateForStamps = (state: GameState) => roundsToCome(state) < 2

/** What has arrived, for whoever it was sent to. */
export function giftWords({ kind, place, ornament }: Gift, late = false): { what: string; does: string } {
  switch (kind) {
    case 'weekend': return { what: `A weekend at ${place?.name ?? 'a place they love'}`, does: late ? 'It is too near the end for it to bring a stamp, but it was a kind thought.' : 'It brings a stamp for your passport.' }
    case 'builder': return { what: 'The loan of their best builder', does: 'Your next building work cannot overrun.' }
    case 'seat': return { what: 'A seat in their box at the stadium', does: 'It is an afternoon out, and does nothing else.' }
    default: return { what: ornamentName(ornament), does: 'It stands in your garden for everybody to see, and does nothing else.' }
  }
}

const sentWords = ({ kind, place, ornament }: Gift) => (kind === 'weekend' ? `a weekend at ${place?.name ?? 'a place you love'}` : kind === 'builder' ? 'your best builder' : kind === 'seat' ? 'a seat in your box' : ornamentName(ornament).replace(/^A /, 'a '))

/** What became of the last thing this player sent to somebody. */
export function sentNews({ gifts = [], name }: Player, me: Player): string | null {
  const last = gifts.findLast(({ fromId }) => fromId === me.id)
  if (!last) return null
  const what = sentWords(last)
  if (!last.answered) return `You sent ${what}. ${name} has yet to open it.`
  return last.answered === 'kept' ? `${name} kept what you sent: ${what}.` : `${name} sent back ${what}.`
}
