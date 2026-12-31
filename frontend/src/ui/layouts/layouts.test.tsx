import type { FC } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { GameState, Row, World } from '../../net/protocol'
import { useBoard } from '../../scene/store'
import { useCeremony } from '../../scene/honours/room'
import { useGuide } from '../../scene/town/guide'
import { card, player, race, score, stamps, state } from '../logic/testState'
import { BayButton } from '../common/BayButton'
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
  it(`${name}: keeps the race, the wide world and a contract abroad in view, with the race apart from what may give way to a long read`, () => {
    const me = player()
    const world: World = { id: 'cards', title: 'Nobody can pay', body: 'Nobody can pay for anything.', phase: 'on', left: 2, dreamOff: 0, lines: [] }
    const row: Row = { id: 'row-1', story: 'permits', here: 'Quorrow', other: 'Perrimund', phase: 'papers', title: 'Quiet locks', body: '', left: 2, lines: [] }
    const html = renderToStaticMarkup(<Layout state={state([me], { phase: 'roll', world, row, race: race(), scores: [score('me', 'Ada')] })} me={me} moving={false} open={() => {}} />)
    expect(html).toContain('Quiet locks')
    expect(html).toContain('Nobody can pay')
    if (name !== 'LaptopLayout') expect(html).toMatch(/<div class="[^"]*abroad[^"]*"><button[^>]*><strong>Nobody can pay(?!.*The flag is at).*Quiet locks/)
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

describe('while the whole bay is in view', () => {
  const look = (wide: boolean) => Object.assign(useBoard.getInitialState(), { wide }) // which is what a page drawn without a browser shows
  const me = player()
  const deal = state([me], { phase: 'card', card: card({ title: 'A setback' }), waiting: ['me'] })
  afterEach(() => { look(false) })

  it('folds the sheet on a phone away, and says how to have it back', () => {
    look(false)
    expect(read(PortraitLayout, { state: deal, me })).toMatch(/See the whole bay.*See the board.*A setback/)
    look(true)
    const page = read(PortraitLayout, { state: deal, me })
    expect(page).toMatch(/Back to the board.*Show the move/)
    expect(page).not.toContain('A setback')
    const paused = { ...deal, pause: { byId: 'me', agreed: ['me'], on: true, until: 60_000 } }
    expect(read(PortraitLayout, { state: paused, me })).toContain('Show the pause')
  })

  it('leaves the bay in view of a short phone whatever there was to read', () => {
    const asked = { ...deal, card: card({ kind: 'problem', title: 'A leak' }) }
    const roomy = () => /class="[^"]*roomy/.test(renderToStaticMarkup(<PortraitLayout state={asked} me={me} moving={false} open={() => {}} />))
    look(false)
    expect(roomy()).toBe(true)
    look(true)
    expect(roomy()).toBe(false)
  })

  it('keeps the move beside the board where there is room for both', () => {
    look(true)
    for (const Layout of [LaptopLayout, LandscapeLayout]) expect(read(Layout, { state: deal, me })).toContain('A setback')
  })

  it('keeps the way back on a phone held sideways, whatever there is to read beside it', () => {
    const page = () => renderToStaticMarkup(<LandscapeLayout state={state([me], { phase: 'card', card: card({ kind: 'problem', title: 'A leak' }) })} me={me} moving={false} open={() => {}} />)
    look(false)
    expect(page()).not.toMatch(/class="[^"]*looking/)
    look(true)
    expect(page()).toMatch(/class="[^"]*looking[^"]*">.*Back to the board.*class="[^"]*roomy/)
  })

  it('says in words alone what the button does', () => {
    for (const [wide, words] of [[false, 'See the whole bay'], [true, 'Back to the board']] as const) {
      look(wide)
      const button = renderToStaticMarkup(<BayButton />)
      expect(button).toContain(words)
      expect(button).not.toContain('aria-pressed')
    }
  })
})

describe('at a town', () => {
  const at = (guide: { at: string | null; asked: boolean }) => Object.assign(useGuide.getInitialState(), guide)
  const me = player()
  const turn = state([me], { phase: 'roll', turnId: 'me' })
  afterEach(() => { at({ at: null, asked: false }) })

  it('folds the sheet of an upright phone for whoever asked to go, on their own turn too, with the way to the move in sight', () => {
    at({ at: 'me', asked: true })
    const page = read(PortraitLayout, { state: turn, me })
    expect(page).toContain('Show the move')
    expect(page).not.toMatch(/Roll the di/)
    at({ at: null, asked: false })
    expect(read(PortraitLayout, { state: turn, me })).toMatch(/See the board.*Roll the di/)
  })

  it('folds it for a ceremony as well, and says how to have it back', () => {
    const bea = player({ id: 'bea' })
    const table = state([me, bea], { phase: 'roll', turnId: 'bea', waiting: [] })
    const page = () => read(PortraitLayout, { state: table, me })
    expect(page()).toContain('See the board')
    Object.assign(useCeremony.getInitialState(), { playerId: 'bea' })
    expect(page()).toContain('Show the move')
    Object.assign(useCeremony.getInitialState(), { playerId: null })
  })

  it('leaves what they may be reading to somebody who is taken there', () => {
    at({ at: 'me', asked: false })
    expect(read(PortraitLayout, { state: turn, me })).toMatch(/See the board.*Roll the di/)
  })

  it('keeps the move beside the town where there is room for both', () => {
    at({ at: 'me', asked: true })
    for (const Layout of [LaptopLayout, LandscapeLayout]) expect(read(Layout, { state: turn, me })).toMatch(/Roll the di/)
  })
})
