import type { Card, GameState, Landmark, LandmarkId, Player } from '../../net/protocol'
import { money } from '../../net/money'
import { isDeal } from './cardMoney'
import { isLastRound } from './closing'
import { inSentence } from './craze'
import { plural } from './words'

type Built = Pick<GameState, 'landmarks'>

/** Whether a landmark is working for everybody. */
export const isFinished = ({ landmarks = [] }: Built, id: LandmarkId): boolean => landmarks.some((landmark) => landmark.id === id && Boolean(landmark.done))

/** Those that parts can be bought of today. */
export const onOffer = ({ landmarks = [] }: Built): Landmark[] => landmarks.filter(({ open }) => open)

/** The one on offer that is closest to being finished, or the first of those that are level. */
export const nearestDone = (state: Built): Landmark | undefined =>
  onOffer(state).reduce<Landmark | undefined>((best, each) => (best && best.parts.length >= each.parts.length ? best : each), undefined)

/** "the Ferry or the Tram" */
export const offeredWords = (state: Built): string => onOffer(state).map(({ name }) => inSentence(name)).join(' or ')

/** The first round in which they may buy again, while they have to wait for it. The server says nothing of a wait that the last round overrides. */
export function waitsFor(state: GameState, { building }: Player): number | null {
  const from = building?.from ?? 0
  return from > (state.race?.round ?? 0) ? from : null
}

/** What this player's next part costs, if there is one to be had before the end, whether or not they can pay for it or buy it today. */
export function nextPart(state: GameState, me: Player): { cost: number; landmark: Landmark } | null {
  const landmark = nearestDone(state)
  if (!landmark || !me.building || me.ring !== 'outer' || state.encore || me.building.bought >= me.building.most) return null
  if (isLastRound(state) && waitsFor(state, me)) return null // there will be no later round to buy it in
  return { cost: me.building.cost, landmark }
}

/** Why no part can be bought now, or null while one can. Not having the money is another matter, since that can be seen from the price. */
export function buildShut(state: GameState, me: Player): string | null {
  if (state.encore) return 'Nothing more is built now that the result is safe. What is finished goes on working.'
  if (onOffer(state).length === 0) return 'There is nothing left to build.'
  if (me.ring === 'inner' || !me.building) return 'You can build once you are in The Good Life.'
  if (me.building.bought >= me.building.most) return `You have paid for ${plural(me.building.most, 'part')}, which is as many as anybody may.`
  const waits = waitsFor(state, me)
  if (waits && isLastRound(state)) return 'You have built something in this round already, and there is no other to come.'
  if (waits) return `You have only just built something. You can again from round ${waits}.`
  if (state.turnId === me.id && state.phase === 'roll') return null
  return state.turnId === me.id ? 'You have rolled. You can build at the start of a turn, before you roll.' : `It is ${state.players.find(({ id }) => id === state.turnId)?.name ?? 'somebody'}'s turn. You can build on yours, before you roll.`
}

/** Whether they could pay for a part here and now. */
export const canBuild = (state: GameState, me: Player): boolean => buildShut(state, me) === null && (me.building?.cost ?? Infinity) <= me.cash

/** "2 of 3 parts paid for" */
export const partsSoFar = ({ parts, of }: Landmark): string => `${parts.length} of ${of} parts paid for`

/** How many parts of anything a player has paid for. */
export const partsOf = ({ landmarks = [] }: Built, id: string): number => landmarks.reduce((sum, { parts }) => sum + parts.filter(({ playerId }) => playerId === id).length, 0)

/** What a finished landmark takes off this card, for whoever reads it. It goes by the price on the board, since some outings are asked for elsewhere. */
export function thanksWords(state: GameState, card: Card): string | null {
  if (card.kind === 'visit') {
    const usual = state.outer.find(({ place }) => place && place.name === card.place?.name)?.price ?? 0
    return isFinished(state, 'ferry') && (card.cost ?? 0) < usual ? `Half price, thanks to the Ferry. It was ${money(usual)}.` : null
  }
  if (card.kind === 'repair') return isFinished(state, 'workshop') && !card.vat && !card.repair?.outcome ? 'Half price, thanks to the Workshop.' : null
  const { approach } = card
  return approach && isDeal(card) && approach.fee === 0 && !approach.check && !approach.reveal && !card.taken && isFinished(state, 'lookout') ? 'Looking into it costs nothing, thanks to the Lookout.' : null
}
