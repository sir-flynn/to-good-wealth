import { dreamHere } from '../../net/dreamHere'
import type { Card, GameState } from '../../net/protocol'
import { AFTER_ANOTHER } from '../../ui/table/times'
import { find, nearness, type Change, type Cue } from './cue'

const HOUSEHOLD = /boiler|washing machine|energy|leak/i
const MOTORING = /tyre|\bMOT\b|parking|\bcar\b/i
const SMALLEST_BIG_DEAL = 7000 // small deals ask for less than this down, big ones for more

/** A new card, and what it announces. */
export function cardCues({ before, after, myId, calm }: Change, at: number): Cue[] {
  const { card } = after
  if (!card) return before.card ? [{ id: 'card-out', at, gain: 0.6 }] : []
  if (card.id === before.card?.id) return []
  const near = nearness(after.turnId, myId)
  const comes = at + (!calm && (before.card || before.phase === 'choose') ? AFTER_ANOTHER : 0) // as it is seen to
  const cues: Cue[] = [{ id: 'card-in', at: comes, gain: near }]
  if (before.phase === 'choose') cues.push({ id: (card.cost ?? 0) >= SMALLEST_BIG_DEAL ? 'choose-big' : 'choose-small', at, gain: near })
  if (card.place) cues.push({ id: 'globe-spin', at: at + 150, gain: 0.5 * near }, { id: 'globe-pin', at: at + 1500, gain: 0.5 * near })
  const announcement = announce(card, after)
  if (announcement) cues.push({ id: announcement, at: at + 250, gain: near })
  if (after.turnId === myId) {
    if (card.kind === 'baby' && children(after, myId) > children(before, myId)) cues.push({ id: 'sting-baby', at: at + 600 })
    if (card.kind === 'redundancy') cues.push({ id: 'sting-redundancy', at: at + 600 })
    if (card.kind === 'problem') cues.push({ id: 'sting-setback', at: at + 600 })
  }
  return cues
}

function announce(card: Card, state: GameState): string | null {
  switch (card.kind) {
    case 'bill':
      if (HOUSEHOLD.test(card.title)) return 'bill-boiler'
      return MOTORING.test(card.title) ? 'bill-car' : 'bill'
    case 'problem': return card.publicity?.problem?.group === 'world' ? 'setback-storm' : 'setback-tax'
    case 'car': return 'bill-car'
    case 'tax': return card.gain ? 'market-offer' : 'ui-notify'
    case 'market':
    case 'approach': return 'market-offer'
    case 'publicity':
    case 'letter':
    case 'caller':
    case 'sealed':
    case 'hobby':
    case 'meeting': return 'ui-notify'
    case 'baby': return 'baby'
    case 'company': return card.effect === 'cost' || card.effect === 'shrink' || card.effect === 'close' ? 'bill' : 'market-offer'
    case 'redundancy': return 'redundancy'
    case 'dream': {
      const dreamId = dreamHere(state)
      return dreamId && `dream-${dreamId}`
    }
    default: return null
  }
}

const children = (state: GameState, id: string) => find(state, id)?.children ?? 0

/** The listener turned a place down. */
export function declineCues({ before, after, myId }: Change, at: number): Cue[] {
  const { card } = before
  if (!myId || !card || card.taken || before.turnId !== myId || !before.waiting.includes(myId)) return []
  if (card.kind !== 'splurge' && card.kind !== 'visit') return []
  const finished = after.card?.id !== card.id || !after.waiting.includes(myId)
  const went = after.card?.id === card.id && after.card.taken
  return finished && !went ? [{ id: 'stay-in', at }] : []
}
