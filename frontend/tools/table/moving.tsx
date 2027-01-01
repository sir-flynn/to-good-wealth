import type { GameState, Roll } from '../../src/net/protocol'
import { card, holding, stamps } from '../../src/ui/logic/testState'
import { Hud } from '../../src/ui/Hud'
import { arrived } from './moments/h'
import { cafe, evening, goodLife } from './people'

/** Something that moves: the game before and after it, or what is pressed. tools/table/motions.mjs looks at them. */
export interface Motion {
  name: string
  from: GameState
  /** What the server sends next, or several things one after another, of which the last is looked at. */
  to?: GameState[]
  /** Pressed to begin it, by its name or words. After `to`, if there is that too. */
  press?: string[]
  /** Where there is such a thing at all. */
  only?: 'laptop' | 'upright'
  /** How long it may take from beginning to end, by the rules. */
  most: number
}

const offer = { ...cafe, id: 'cafe', offers: [110_000, 100_000, 90_000], seller: 'They would like to be gone by Friday.' }
const at = (state: GameState, patch: Partial<GameState>): GameState => ({ ...state, ...patch })
const grind = evening()
const deal = at(grind, { phase: 'card', card: offer })
const shop = holding({ id: 'cafe', kind: 'business', class: 'cafe', name: 'Concept cafe', price: 120_000, mortgage: 98_000, cashflow: 230 })
const bought = evening({ cash: 8_741, holdings: [shop], finances: { passive: 460, income: 8860, expenses: 6173, cashflow: 2687 }, cashMoves: [{ change: -2000, why: 'Concept cafe' }] }, { phase: 'card', card: { ...offer, offers: undefined, cashflow: 230, taken: true } })
const dinner = card({ id: 'dinner', kind: 'splurge', title: 'Hawksmoor Air Street', body: 'A table for two, and the good chips.', cost: 400, place: { id: 'h', name: 'Hawksmoor Air Street', category: 'restaurant', lat: 0, lng: 0 } })
const out = goodLife({}, { phase: 'card', card: dinner })
const stamped = goodLife({ cash: 639_600, stamps: stamps(6), cashMoves: [{ change: -400, why: 'Hawksmoor Air Street' }] }, { phase: 'card', card: { ...dinner, taken: true } })
const payday = evening({ cash: 13_198, cashMoves: [{ change: 2457, why: 'Payday' }], holdings: [shop] }, { phase: 'card', card: card({ id: 'pay', kind: 'payday', title: 'Payday', body: 'It is that day again.', cashflow: 2457 }) })
const bill = evening({ cash: 10_201, cashMoves: [{ change: -540, why: 'The boiler' }] }, { phase: 'card', card: card({ id: 'boiler', title: 'The boiler', body: 'It has made its last noise.', cost: 540 }) })
const buyer = evening({ holdings: [shop] }, { phase: 'card', card: card({ id: 'market', kind: 'market', class: 'cafe', title: 'Somebody wants a cafe', body: 'They have eaten there, and would still like to buy it.', mult: 110 }) })
const held = { holdings: [shop, holding({ id: 'logic', kind: 'shares', class: 'logic', name: 'Crumpet Logic', price: 12, qty: 230 })] }
const ruin = card({ id: 'ruin', title: 'The roof', body: 'It was up there yesterday.', cost: 90_000 })
const broke = evening({ cash: 3500, holdings: [], finances: { passive: 0, income: 8400, expenses: 6173, cashflow: 2227 }, cashMoves: [{ change: -7241, why: 'A fresh start' }] }, { phase: 'card', card: ruin, lastRoll: { seq: 9, playerId: 'me', dice: [4], ring: 'inner', from: 0, to: 4, freshStart: { sold: ['Concept cafe', 'Crumpet Logic'], cleared: 9000, cash: 3500 } } as Roll })
const roll = (state: GameState): GameState => ({ ...state, lastRoll: { seq: 9, playerId: 'me', dice: [4], ring: 'inner', from: 0, to: 4 } as Roll })
const theirs = at(grind, { turnId: 'clem', waiting: ['clem'], turnNo: 201 })
const won = goodLife({ cash: 40_000, stamps: stamps(11), dreamTurn: 200 })

export const motions: Motion[] = [
  { name: 'a card is dealt', from: grind, to: [deal], most: 320 },
  { name: 'a card goes aside', from: deal, to: [theirs], most: 480 },
  { name: 'a card is turned', from: deal, press: ['Make an offer'], most: 240 },
  { name: 'something is bought', from: deal, to: [bought], most: 760 },
  { name: 'what was bought becomes a key', from: bought, to: [at(bought, { phase: 'roll', card: null, turnId: 'rafe', turnNo: 201 })], most: 480 },
  { name: 'a bill and its slip', from: grind, to: [bill], most: 600 },
  { name: 'a payday goes into the book', from: grind, to: [payday], most: 1020 },
  { name: 'somebody wants a key', from: evening({ holdings: [shop] }), to: [buyer], most: 600 },
  { name: 'a fresh start takes all of it', from: { ...evening(held), lastRoll: { ...broke.lastRoll!, freshStart: undefined } }, to: [broke], most: 1100 },
  { name: 'a stamp comes down', from: out, to: [stamped], most: 800 },
  { name: 'the passport is stamped', from: out, to: [at({ ...stamped, card: null, phase: 'roll' }, {})], most: 800 },
  { name: 'the dice leave their block', from: grind, to: [roll(grind)], most: 320 },
  { name: 'the turn passes', from: theirs, to: [at(theirs, { turnId: 'rafe', waiting: ['rafe'], turnNo: 202 })], most: 440 },
  { name: 'somebody else has a card', from: theirs, to: [at(theirs, { phase: 'card', card: offer })], most: 320 },
  { name: 'out of The Grind', from: evening({ holdings: [shop] }), to: [goodLife()], most: 1600 },
  { name: 'out of The Grind with the welcome', from: evening({ holdings: [shop] }), to: [arrived()], most: 1600 },
  { name: 'the welcome is put away', from: evening({ holdings: [shop] }), to: [arrived()], press: ['Carry on'], most: 700, only: 'laptop' },
  { name: 'their card after a yes', from: at(theirs, { phase: 'card', card: { ...offer, offers: undefined, taken: true } }), to: [at(theirs, { turnId: 'rafe', waiting: ['rafe'], turnNo: 202 })], most: 480 },
  { name: 'a dream is won', from: goodLife({ cash: 6_040_000, stamps: stamps(11) }), to: [won], most: 1000 },
  { name: 'the book opens', from: grind, press: ['Bank book'], most: 300 },
  { name: 'the book closes', from: grind, press: ['Bank book', 'Close the book'], most: 220 },
  { name: 'a place card opens', from: grind, press: ['Rafe'], most: 300 },
  { name: 'the passport opens', from: out, press: ['Passport'], most: 300 },
  { name: 'a card is put away', from: deal, press: ['See the board'], most: 420, only: 'upright' },
]

export const Game = () => <Hud />
