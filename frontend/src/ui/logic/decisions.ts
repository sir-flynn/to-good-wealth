import { hasDream } from '../../net/hasDream'
import type { GameState, Player } from '../../net/protocol'
import { hobbyJustDone } from './hobby'
import { isBought } from './cardMoney'
import { coverOf } from './insurance'
import { justKnown } from './fame'
import { dreamGap, dreamOf } from './progress'
import { canFix } from './rates'

export type DecisionKind = 'suit' | 'gift' | 'grounds' | 'tax' | 'vat' | 'dream' | 'cover' | 'rate' | 'stay' | 'hobby' | 'partner'

/** News that takes some reading: a first turn in The Good Life or in the public eye, something in the papers, a brown envelope, or the end of a hobby's story with something to settle about it. */
const hasNews = (state: GameState, me: Player) => me.escapedTurn === state.turnNo || justKnown(state, me) || Boolean(me.fame?.news) || Boolean(me.ministry?.news) || Boolean(me.vat?.news) || Boolean(me.taxes?.news) || Boolean(me.dreamLife?.news) || Boolean(me.hobbyNews) && hobbyJustDone(me)

/** More than one thing to settle, a case to answer, or news about this player. See useCrowded for how a case ended, and for news about everybody. */
export const isCrowded = (state: GameState, me: Player) =>
  state.phase === 'roll' && state.turnId === me.id && (openDecisions(state, me).length > 1 || caseToAnswer(state, me) !== undefined || hasNews(state, me))

/** A deal, shares, a business that may grow or a stranger's offer, before this player has answered: its figures are what decides it. */
export const isWeighing = ({ phase, turnId, waiting, card }: GameState, me: Player) =>
  phase === 'card' && turnId === me.id && waiting.includes(me.id) && Boolean(card && !card.taken && (isBought(card) || card.kind === 'company' || card.approach))

/** The oldest grounds that this player can do something about today. */
export const dueGrounds = ({ grounds = [] }: Player) => grounds.find(({ waits }) => !waits)

/** The case against this player that they have yet to answer, which comes before their roll. */
export const caseToAnswer = ({ suits = [] }: Pick<GameState, 'suits'>, me: Player) => suits.find(({ phase, toId }) => phase === 'served' && toId === me.id)

export const giftToAnswer = ({ gifts = [] }: Player) => gifts.find(({ answered }) => !answered)

/** What other players have put to this one. Only one is asked at a time, and the rest wait for another turn. */
function fromOthers(state: GameState, me: Player): DecisionKind | null {
  if (caseToAnswer(state, me)) return 'suit'
  if (giftToAnswer(me)) return 'gift'
  return dueGrounds(me) ? 'grounds' : null
}

/** Whether a dream that was reserved can be bought from wherever they are. */
function canCollect(state: GameState, me: Player): boolean {
  const dream = dreamOf(state, me)
  if (!dream || !me.reserved || hasDream(me)) return false
  const { cash, stamps } = dreamGap(me, dream)
  return cash === 0 && stamps === 0
}

/** What a player may settle before they roll. Whatever rolling could take away comes first. */
export function openDecisions(state: GameState, me: Player): DecisionKind[] {
  const { rates } = state
  const asked = fromOthers(state, me)
  const open: Record<DecisionKind, boolean> = {
    suit: asked === 'suit',
    gift: asked === 'gift',
    grounds: asked === 'grounds',
    tax: Boolean(me.ministry?.late),
    vat: Boolean(me.vat?.late),
    dream: canCollect(state, me),
    cover: Boolean(coverOf(me).quote),
    rate: Boolean(rates && canFix(rates, me)),
    stay: Boolean(me.residency?.months.length),
    hobby: hobbyJustDone(me),
    partner: me.partner?.status === 'seeing',
  }
  return (Object.keys(open) as DecisionKind[]).filter((kind) => open[kind])
}
