import type { FC } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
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
    expect(read(Layout, { state: bill, me })).toContain('You can buy Starbonne. 6 spaces ahead. You cannot roll past it.')
    expect(read(Layout, { state: bill, me: { ...me, stamps: stamps(7) } })).not.toContain('You can buy')
    const there = { ...me, pos: 4 }
    const offered = state([there], { card: card({ kind: 'dream', title: 'Starbonne' }) })
    expect(read(Layout, { state: offered, me: there })).not.toContain('You can buy Starbonne.')
  })
  it(`${name}: says why the cash last changed`, () => {
    const me = player({ cashMoves: [{ change: 900, why: 'Payday' }, { change: -4200, why: 'The boiler' }] })
    const page = read(Layout, { state: state([me], { phase: 'roll' }), me })
    expect(page).toContain('-£4,200 The boiler')
    expect(page).not.toContain('£900')
  })
}
