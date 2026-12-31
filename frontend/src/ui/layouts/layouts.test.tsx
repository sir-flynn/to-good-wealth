import type { FC } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import type { GameState } from '../../net/protocol'
import { card, player, stamps, state } from '../logic/testState'
import { LandscapeLayout } from './LandscapeLayout'
import { LaptopLayout } from './LaptopLayout'
import { PortraitLayout } from './PortraitLayout'
import type { LayoutProps } from './props'

vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

const read = (Layout: FC<LayoutProps>, props: Pick<LayoutProps, 'state' | 'me'>) =>
  renderToStaticMarkup(<Layout {...props} moving={false} open={() => {}} />).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')

for (const [name, Layout] of Object.entries({ LaptopLayout, PortraitLayout, LandscapeLayout })) {
  it(`${name}: says a dream can be bought, and how far it is, until it is bought`, () => {
    const me = player({ ring: 'outer', cash: 7_000_000, stamps: stamps(8), pos: 30 })
    const bill = state([me], { turnId: 'bea', waiting: ['bea'], card: card({ title: 'A setback' }) })
    expect(read(Layout, { state: bill, me })).toContain('Reach Starbonne to buy it 6 spaces ahead. You cannot roll past it.')
    expect(read(Layout, { state: bill, me: { ...me, stamps: stamps(7) } })).not.toContain('to buy it')
    const there = { ...me, pos: 4 }
    const offered = state([there], { card: card({ kind: 'dream', title: 'Starbonne' }) })
    expect(read(Layout, { state: offered, me: there })).not.toContain('to buy it')
  })
  it(`${name}: lets somebody read the stock market in either ring, on their turn or while another plays, and says when a company has gone`, () => {
    const me = player({ skipTurns: 1 })
    const bea = player({ id: 'bea', name: 'Bea' })
    const companies = [{ id: 'c', name: 'Pop', about: '', price: 9, reports: [] }]
    const endings = [{ id: 'e', name: 'Polite Parking', kind: 'bust' as const, title: '', body: '', price: 0, turn: 3, stakes: [{ playerId: 'me', kept: 10, paid: 300, sold: 0, takings: 0 }] }]
    const page = (patch: Partial<GameState>, who = me) => read(Layout, { state: state([who, bea], { companies, endings, turnNo: 4, phase: 'roll', turnId: 'bea', ...patch }), me: who })
    expect(page({})).toMatch(/[Ss]tock market/)
    expect(page({})).toContain('Polite Parking went bust. You held on and lost the £300 you put in.')
    expect(page({ turnId: 'me' })).toContain('Polite Parking went bust.')
    const theirs = card({ kind: 'publicity', title: 'A question', publicity: { answers: [] } })
    expect(page({ phase: 'card', card: theirs, waiting: ['bea'] })).toContain('Stock market')
    const out = { ...me, ring: 'outer' as const }
    expect(page({}, out)).toMatch(/[Ss]tock market/)
    expect(page({ turnId: 'me' }, out)).toMatch(/[Ss]tock market/)
    expect(page({ phase: 'card', card: theirs, waiting: ['bea'] }, out)).toContain('Stock market')
  })
  it(`${name}: says why the cash last changed`, () => {
    const me = player({ cashMoves: [{ change: 900, why: 'Payday' }, { change: -4200, why: 'The boiler' }] })
    const page = read(Layout, { state: state([me], { phase: 'roll' }), me })
    expect(page).toContain('-£4,200 The boiler')
    expect(page).not.toContain('£900')
  })
}

it('makes room beside the board on a phone held sideways for a question from the press, until it is answered', () => {
  const me = player({ ring: 'outer' })
  const roomy = (patch: Partial<GameState>) => /class="[^"]*roomy/.test(renderToStaticMarkup(<LandscapeLayout state={state([me, player({ id: 'bea' })], { phase: 'card', ...patch })} me={me} moving={false} open={() => {}} />))
  const answers = ['Say nothing', 'Say sorry', 'Say more']
  const asked = card({ kind: 'publicity', title: 'A question', publicity: { answers } })
  expect(roomy({ card: asked, waiting: ['me'] })).toBe(true)
  expect(roomy({ card: asked, waiting: ['bea'], turnId: 'bea' })).toBe(false)
  expect(roomy({ card: card({ title: 'A setback' }), waiting: ['me'] })).toBe(false)
  const outcome = { chosen: 0, change: 0, reputation: 40, notes: [], lesson: '', text: 'They wrote it down.' }
  expect(roomy({ card: { ...asked, publicity: { answers, outcome } }, waiting: ['me'] })).toBe(false)
})
