import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import type { GameState } from '../../net/protocol'
import { card, player, state } from '../logic/testState'
import { InvestorReports } from './InvestorReports'

vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

const me = player({ holdings: [{ id: 's', kind: 'shares', class: 'toast', name: 'Tidal Toast', price: 18, worth: 20, mortgage: 0, cashflow: 0, qty: 10 }] })
const companies = [{ id: 'toast', name: 'Tidal Toast', about: '', price: 20, reports: [{ title: 'News', body: '', price: 20, sales: 5, runway: 9, bosses: 0 as const }] }]
const sheet = (patch: Partial<GameState>, who = me) =>
  renderToStaticMarkup(<InvestorReports state={state([who, player({ id: 'bea', name: 'Bea' })], { companies, ...patch })} me={who} onClose={() => {}} />)

it('sells and buys while somebody else plays, with their card on the table or not', () => {
  for (const patch of [{ phase: 'roll', turnId: 'bea' }, { phase: 'card', turnId: 'bea', waiting: ['bea'], card: card({ title: 'A bill' }) }] as Partial<GameState>[]) {
    const page = sheet(patch)
    expect(page).toContain('Sell 10 Tidal Toast for £200')
    expect(page).toMatch(/Buy \d+ Tidal Toast/)
    expect(page).not.toMatch(/>Borrow</) // which waits for a turn of their own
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
