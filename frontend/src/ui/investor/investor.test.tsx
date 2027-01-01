import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import type { Ending, GameState, Listing } from '../../net/protocol'
import { card, holding, player, state } from '../logic/testState'
import { cardShut } from './CardShares'
import { InvestorReports } from './InvestorReports'
import { companyPage, firstPage, isNew, moved, paidEach, paidWords, pageNow } from './pages'

vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

const me = player({ holdings: [{ id: 's', kind: 'shares', class: 'toast', name: 'Tidal Toast', price: 18, worth: 20, mortgage: 0, cashflow: 0, qty: 10 }] })
const companies = [{ id: 'toast', name: 'Tidal Toast', about: '', price: 20, reports: [{ title: 'News', body: '', price: 20, sales: 5, runway: 9, bosses: 0 as const }] }]
const sheet = (patch: Partial<GameState>, who = me) =>
  renderToStaticMarkup(<InvestorReports state={state([who, player({ id: 'bea', name: 'Bea' })], { companies, ...patch })} me={who} onClose={() => {}} />).replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ')

it('sells and buys while somebody else plays, with their card on the table or not', () => {
  for (const patch of [{ phase: 'roll', turnId: 'bea' }, { phase: 'card', turnId: 'bea', waiting: ['bea'], card: card({ title: 'A bill' }) }] as Partial<GameState>[]) {
    const page = sheet(patch)
    expect(page).toContain('Sell 10 Tidal Toast for £200')
    expect(page).toMatch(/Buy \d+ Tidal Toast/)
    expect(page).not.toMatch(/Borrow/) // which waits for a turn of their own
  }
})

it('says why the market is shut after a roll, and can still be read', () => {
  const page = sheet({ phase: 'card', turnId: 'me', card: card({ title: 'A bill' }) })
  expect(page).toContain('the market is shut until your turn is over')
  expect(page).toContain('News')
  expect(page).not.toContain('Sell 10')
})

it('offers nobody a loan for a share in somebody else\'s turn', () => {
  expect(sheet({ phase: 'roll', turnId: 'bea' }, { ...me, cash: 5 })).not.toMatch(/Borrow £|Borrow and/)
})

const listing = (id: string, prices: number[]): Listing => ({ id, name: id.toUpperCase(), about: '', price: prices.at(-1)!, reports: prices.map((price) => ({ title: 'News', body: '', price, sales: 0, runway: 9, bosses: 0 })) })
const ended: Ending = { id: 'ending-1', name: 'B', kind: 'bust', title: 'Gone', body: '', price: 0, turn: 3, stakes: [{ playerId: 'me', kept: 10, paid: 300, sold: 0, takings: 0 }] }

it('opens at news of what is theirs, then at any news, then at what is theirs', () => {
  const table = state([me], { companies: [listing('a', [9]), listing('b', [9, 8]), listing('c', [9])] })
  const mine = player({ holdings: [holding({ kind: 'shares', class: 'c' })] })
  expect(firstPage(table, mine, [])?.id).toBe('c')
  expect(firstPage(table, mine, ['a:1', 'b:1', 'c:1'])?.id).toBe('b')
  expect(firstPage(table, mine, ['a:1', 'b:2', 'c:1'])?.id).toBe('c')
  expect(firstPage(table, player(), ['a:1', 'b:2', 'c:1'])?.id).toBe('a')
  expect(firstPage(state([me]), me, [])).toBeNull()
  expect(isNew(['a:1'], listing('a', [9]))).toBe(false)
})

it('shows how a company ended to somebody who was reading it, and never the next one under their hand', () => {
  const page = companyPage(listing('b', [9]))
  expect(pageNow(state([me], { companies: [listing('a', [9]), listing('new', [20])], endings: [ended] }), page)).toEqual({ ending: ended })
  expect(pageNow(state([me], { companies: [listing('a', [9]), listing('b', [9, 4])], endings: [ended] }), page).company?.price).toBe(4)
})

it('says how others ended, and has something to say without any company', () => {
  expect(sheet({ phase: 'roll', endings: [ended] })).toMatch(/How others turned out.*Went bust/)
  expect(sheet({ companies: [] }, player())).toContain('No company has shares for sale just now.')
})

it('says how a price has moved and what a share cost, whatever it was', () => {
  expect([[18, 21], [21, 18], [9, 9], [9]].map((prices) => moved(listing('a', prices)))).toEqual(['Up from £18', 'Down from £21', 'The same as before', 'One report so far'])
  expect(paidWords(paidEach(holding({ paid: 18_000, qty: 1200 })))).toBe('£15 each')
  expect(paidWords(paidEach(holding({ paid: 40, qty: 100 })))).toBe('under £1 each')
  expect(paidWords(paidEach(holding({ price: 12, qty: 3 })))).toBe('£12 each')
})

it('sells shares from cards only at the start of a turn of their own in The Good Life', () => {
  const crumpet = holding({ kind: 'shares', class: 'CRMP', name: 'Crumpet Logic', qty: 10, quick: 120 })
  const out = player({ ring: 'outer', holdings: [crumpet] })
  const shut = (patch: Partial<GameState>, who = out, held = crumpet) => cardShut(state([who], patch), who, held)
  expect(shut({ phase: 'roll' })).toBeNull()
  expect(shut({ phase: 'card' })).toContain('You have rolled.')
  expect(shut({ phase: 'roll', turnId: 'bea' })).toContain('on your own turn')
  expect(shut({ phase: 'roll' }, out, { ...crumpet, tied: true })).toContain('first five rounds')
  expect(shut({ phase: 'roll' }, player({ holdings: [crumpet] }))).toContain('when a card for the same company comes up')
})

it('keeps the shares from cards of both rings in the folder, at the price of the latest card', () => {
  const held = [holding({ id: 'c', kind: 'shares', class: 'CRMP', name: 'Crumpet Logic', price: 12, mortgage: 0, cashflow: 0, qty: 230 })]
  for (const ring of ['inner', 'outer'] as const) {
    expect(sheet({ phase: 'roll', tickers: [{ class: 'CRMP', name: 'Crumpet Logic', price: 20 }] }, player({ ring, holdings: held }))).toMatch(/From cards.*Crumpet Logic 230 shares, pay nothing £20/)
  }
})
