import { useState } from 'react'
import type { Card, GameState, Player } from '../../../src/net/protocol'
import { useGame } from '../../../src/net/store'
import { useBoard } from '../../../src/scene/store'
import { useGuide } from '../../../src/scene/town/guide'
import { setTips } from '../../../src/ui/guide/tips'
import { Hud } from '../../../src/ui/Hud'
import { quarters } from '../../../src/ui/logic/testEmpire'
import { card, holding } from '../../../src/ui/logic/testState'
import { Emblem } from '../../../src/ui/table/emblems/Emblem'
import type { EmblemName } from '../../../src/ui/table/emblems/names'
import type { Drawn } from '../moment'
import { evening, goodLife } from '../people'

/** The whole game, with a button pressed once it is there. */
function InGame({ tips, press }: { tips?: boolean; press?: string }) {
  useState(() => {
    setTips(Boolean(tips))
    useGame.setState({ status: 'open', letters: null })
    useBoard.setState({ wide: false, looking: false, picture: 'drawn' })
    useGuide.setState({ open: false, at: null, asked: false })
  })
  const find = (root: HTMLDivElement | null) => {
    if (!root || !press) return
    setTimeout(() => [...document.querySelectorAll<HTMLElement>('#current-move :is(button, summary)')].find((one) => one.innerText.startsWith(press))?.click())
  }
  return <div ref={find} style={{ display: 'contents' }}><Hud /></div>
}

const show = (name: string, state: GameState, scene: Parameters<typeof InGame>[0] = {}, more: Partial<Drawn> = {}): Drawn => ({ name: `i ${name}`, state, show: () => <InGame {...scene} />, ...more })
const dealt = (shown: Card, me: Partial<Player> = {}, more: Partial<GameState> = {}) => evening(me, { phase: 'card', card: shown, ...more })
const outside = (shown: Card, me: Partial<Player> = {}, more: Partial<GameState> = {}) => goodLife(me, { phase: 'card', card: shown, quarters: quarters(), ...more })

/** As the drawings have it. The server splits the words into what the seller lets on and what it is. */
const cafe = card({
  id: 'cafe', kind: 'business', class: 'cafe', title: 'Concept cafe', seller: 'The owner’s flights are booked. The passport is on the counter.', body: 'It serves only toast, and only on slates.',
  price: 120_000, mortgage: 98_000, cost: 22_000, cashflow: -250, worth: 65_000, offers: [108_000, 65_000], trade: { turnover: 64_000, customers: 'public' },
  month: { in: [{ name: 'Takings', amount: 1650 }], out: [{ name: 'Mortgage', amount: 400 }, { name: 'Staff', amount: 830 }, { name: 'Stock', amount: 670 }] },
})
const taxed = { ...cafe, seller: 'The seller has a tax bill due, and has mentioned the date twice.' }
/** The longest of everything that the decks have. */
const longest = card({
  id: 'long', kind: 'property', class: 'block of flats', title: 'House opposite the lecture hall', seller: 'The seller has a number in mind, and a slightly lower one they would rather not mention.',
  body: 'Trumpets are on Saturdays. The rent is low because of Saturdays, but it may sell well to somebody who likes brass.', price: 290_000, mortgage: 274_000, cost: 16_000, cashflow: 1150, worth: 290_000, offers: [275_500, 261_000, 246_500], lifts: { name: 'Tenants', size: 2 },
  month: { in: [{ name: 'Rent', amount: 14_050 }], out: [{ name: 'Mortgage', amount: 4250 }, { name: 'Upkeep', amount: 4750 }, { name: 'Caretaker', amount: 3900 }] },
})
const big = card({
  id: 'big', kind: 'property', class: 'block of flats', title: 'Forty snack machines at an airport', sayso: true, seller: longest.seller, price: 1_600_000, mortgage: 1_240_000, cost: 360_000, cashflow: 80_000, worth: 1_600_000, offers: [1_520_000, 1_440_000, 1_360_000],
  body: 'A notice in the hall thanks the residents for three years of patience, and invites them to try the new lifts. Sixty people have signed it, says the seller, to say thank you.', quarters: [1, 2], approach: { pays: 0, fee: 32_000, clues: [] },
  month: { in: [{ name: 'Rent', amount: 220_000 }], out: [{ name: 'Mortgage', amount: 74_000 }, { name: 'Upkeep', amount: 43_000 }, { name: 'Caretaker', amount: 23_000 }] },
})
const shares = card({ id: 'shares', kind: 'shares', class: 'DRZL', title: 'Drizzle & Daughters', body: 'Umbrellas. The forecast was dry, so nobody wants the shares.', price: 5, low: 5, high: 40 })
const buyer = card({ id: 'buyer', kind: 'market', class: 'flat', mult: 135, title: 'Holiday company on the phone', body: 'They have always wanted to run a guest house. Do not talk them out of it.' })
const flat = holding({ id: 'flat', name: 'Flat with a balcony', price: 62_000, mortgage: 57_000, cashflow: 180, worth: 70_000 })
const quote = { amount: 12_000, fee: 1380, cash: 10_620, monthly: 60, owed: 69_000 }
const lent = { remortgages: [{ id: 'flat', name: flat.name, worth: 94_500, owed: 57_000, limit: 75, quotes: [quote] }] }
const held = holding({ id: 'd', kind: 'shares', class: 'DRZL', name: 'Drizzle & Daughters', price: 12, mortgage: 0, cashflow: 0, qty: 400 })
const losing = { finances: { passive: 230, income: 6303, expenses: 6173, cashflow: 130 } }
const theirs = { turnId: 'rafe', waiting: ['rafe'] }
const DRAWING = { apart: { passport: 'the drawing has two tops and no picture of the dream', shares: 'the drawing has two tops and no picture of the dream' } }
const ALL: EmblemName[] = ['toast', 'laundry', 'car wash', 'storage', 'vending', 'online shop', 'food truck', 'certificate', 'terrace', 'flat', 'garage', 'student house', 'block', 'guest house', 'holiday let']

/** Deals, shares and buyers. */
export const moments: Drawn[] = [
  show('deal', dealt(cafe), {}, { drawing: { '1366x768': 'B-Deal', '844x390': 'B-PhoneSide' }, ...DRAWING }),
  show('deal with the money', dealt(cafe, { cash: 41_300 })),
  show('deal with little left', dealt(cafe, { cash: 23_100 })),
  show('deal that pays', dealt({ ...longest, title: 'Station cafe', class: 'cafe', month: { in: [{ name: 'Takings', amount: 9750 }], out: [{ name: 'Mortgage', amount: 290 }, { name: 'Staff', amount: 4150 }, { name: 'Stock', amount: 3360 }] }, cashflow: 1950 }, { cash: 41_300 })),
  show('deal with VAT', dealt({ ...cafe, trade: { ...cafe.trade!, takes: 330 } }, { vat: { registered: true } as Player['vat'] })),
  show('deal explained to somebody new', dealt(cafe), { tips: true }),
  show('deal with more about it', dealt(cafe), { press: 'More about it' }),
  show('offers', dealt(taxed), { press: 'Make an offer' }),
  show('offers with the money', dealt(taxed, { cash: 41_300 }), { press: 'Make an offer' }),
  show('offers beyond a loan', dealt({ ...taxed, cost: 90_000, mortgage: 30_000 }), { press: 'Make an offer' }),
  show('deal that would lose money', dealt({ ...taxed, offers: undefined, cost: 14_000 }, losing)),
  show('offers that would lose money', dealt(taxed, losing), { press: 'Make an offer' }),
  show('longest deal', dealt(longest, { cash: 123_456_789 })),
  show('longest deal and short', dealt(longest, { cash: 900 })),
  show('longest offers', dealt(longest, { cash: 900 }), { press: 'Make an offer' }),
  show('seller who met halfway', dealt({ ...taxed, offers: undefined, price: 101_000, mortgage: 90_000, cost: 11_000, haggle: { asked: 120_000, offered: 65_000, answer: 'meet', reply: 'The seller winces, then writes a different number on the back of an envelope.' } })),
  show('seller who has gone', dealt({ ...taxed, offers: undefined, floor: 90_000, haggle: { asked: 120_000, offered: 65_000, answer: 'gone', reply: 'The seller has taken a better offer, which was not difficult to find.' } })),
  show('deal bought', dealt({ ...taxed, offers: undefined, taken: true, floor: 105_000 })),
  show('big deal', outside(big)),
  show('big deal with a service charge', outside({ ...big, class: 'flat', month: { in: [{ name: 'Rent', amount: 149_000 }], out: [{ name: 'Mortgage', amount: 47_000 }, { name: 'Service charge', amount: 50_000 }] }, cashflow: 52_000 })),
  show('big deal out of reach', outside(big, { cash: 90_000 })),
  show('big deal and where it would stand', outside(big), { press: 'Buy it' }),
  show('big deal and its offers', outside(big), { press: 'Make an offer' }),
  show('big deal surveyed', outside({ ...big, offers: undefined, approach: { ...big.approach!, check: { clean: false, title: 'There are questions to ask', body: 'The surveyor asked for one more document. The seller went to look for it, and has not come back.' } } })),
  show('big deal with a snag', outside({ ...big, offers: undefined, taken: true, floor: 1_500_000, snag: 'It had been visited forty times, and never mended. Most of the tenants had moved to somewhere drier.' }, { holdings: [holding({ name: big.title, snag: 'It had been visited forty times, and never mended. Most of the tenants had moved to somewhere drier.', cashflow: 28_000, worth: 1_040_000, quarter: 2 })] })),
  show('business that could grow', dealt(card({ id: 'grow', kind: 'company', effect: 'grow', stage: 1, title: 'Time to hire', about: 'Market stall', holdingId: 'stall', body: 'You cannot answer the phone and do the work. Your first employee can, and people like them more.', cost: 8000, cashflow: 420 }), { holdings: [holding({ id: 'stall', kind: 'business', class: 'food truck', name: 'Market stall' })] })),
  show('business with large sums', outside(card({ id: 'order', kind: 'company', effect: 'grow', stage: 2, title: 'The big order', about: 'A gold mine', holdingId: 'mine', body: 'A national chain wants a hundred times your usual. You will need equipment, and possibly a lie down.', cost: 1_250_000, cashflow: 164_000 }), { cash: 57_707_200, holdings: [holding({ id: 'mine', kind: 'business', class: 'food truck', name: 'A gold mine' })] })),
  show('business with the largest sums', outside(card({ id: 'order', kind: 'company', effect: 'grow', stage: 2, title: 'The big order', about: 'A gold mine', holdingId: 'mine', body: 'A national chain wants a hundred times your usual. You will need equipment, and possibly a lie down.', cost: 12_500_000, cashflow: 6_000_000 }), { cash: 57_707_200, holdings: [holding({ id: 'mine', kind: 'business', class: 'food truck', name: 'A gold mine' })] })),
  show('business that could float', outside(card({ id: 'float', kind: 'company', effect: 'float', stage: 2, title: 'The stock market has room for one more', about: 'Toastie trailer', holdingId: 'stall', body: 'Three years of audited accounts, one new suit and a balcony over the trading floor. Sell some shares to the public and the money is yours to use.', gain: 180_000 }), { holdings: [holding({ id: 'stall', kind: 'business', class: 'food truck', name: 'Toastie trailer' })] })),
  show('stake in a hotel', outside(card({ id: 'stake', kind: 'venture', title: 'The Grand at the end of the pier', body: 'They would like a partner who does not mind the sea.', cost: 480_000, cashflow: 42_000, month: { in: [{ name: 'Rooms', amount: 105_000 }], out: [{ name: 'Staff', amount: 41_000 }, { name: 'Upkeep', amount: 22_000 }] }, place: { id: 'grand', name: 'The Grand', category: 'hotel', lat: 0, lng: 0 } }))),
  show('shares', dealt(shares)),
  show('shares that pay and are held', dealt({ ...shares, title: 'Thruppenny Energy', price: 25, low: 20, high: 30, cashflow: 5 }, { holdings: [held] })),
  show('shares held to sell', dealt({ ...shares, price: 38 }, { holdings: [held] })),
  show('shares out of reach', dealt({ ...shares, price: 40 }, { cash: 15 })),
  show('shares of others to sell', dealt({ ...shares, price: 38 }, { holdings: [held] }, { turnId: 'rafe', waiting: ['rafe', 'me'] })),
  show('buyer', dealt(buyer, { holdings: [flat], ...lent })),
  show('buyer and the bank', dealt(buyer, { holdings: [flat], ...lent }), { press: 'Keep it and borrow' }),
  show('buyer for several', dealt(buyer, { holdings: [flat, { ...flat, id: 'b', name: 'Flat above the chip shop' }, { ...flat, id: 'c', name: 'Flat with a view of a wall' }], ...lent })),
  show('buyer for nothing', dealt(buyer, { holdings: [] })),
  show('buyer abroad, after tax', outside({ ...buyer, holdingId: 'flat', sale: { gain: 40_000, free: 3000, tax: 8880, net: 46_120 } }, { holdings: [flat] })),
  show('choose', evening({}, { phase: 'choose' })),
  show('choose after a loan', evening({}, { phase: 'choose', lastRoll: { seq: 1, playerId: 'me', dice: [4], ring: 'inner', from: 0, to: 4, borrowed: 3000 } })),
  show('others with a deal', evening({}, { phase: 'card', card: taxed, ...theirs })),
  show('others with a seller who met halfway', evening({}, { phase: 'card', card: { ...taxed, offers: undefined, price: 101_000, mortgage: 90_000, cost: 11_000, haggle: { asked: 120_000, offered: 65_000, answer: 'meet', reply: 'The seller winces, then writes a different number on the back of an envelope.' } }, ...theirs })),
  show('others with shares', evening({}, { phase: 'card', card: shares, ...theirs })),
  show('others with a buyer', evening({ holdings: [] }, { phase: 'card', card: buyer, ...theirs })),
  {
    name: 'i emblems', state: evening(), at: ['1366x768'],
    show: () => <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: 10, padding: 10, width: 1366, boxSizing: 'border-box', overflow: 'hidden' }}>{ALL.map((name) => <div key={name} style={{ display: 'flex', height: 110, gap: 6, overflow: 'hidden' }}><Emblem name={name} /><span style={{ width: 96, height: 96 }}><Emblem name={name} square /></span></div>)}</div>,
  },
]
