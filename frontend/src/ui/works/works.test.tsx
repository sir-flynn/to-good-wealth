import { renderToStaticMarkup } from 'react-dom/server'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import type { GameState, Holding, Player, Way } from '../../net/protocol'
import { holding, player, state } from '../logic/testState'
import { Accounts } from '../money/Accounts'
import { Welcome } from '../turn/First'
import { TheMove } from '../turn/testMove'
import { HoldingSheet } from './HoldingSheet'
import { Cards } from '../table/stages/dealt'

// The layouts ask the browser about its window as soon as they load.
vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

beforeAll(async () => { await Promise.all([Cards.fetch(), Welcome.fetch()]) }) // which a game does as it opens

const proper: Way = { cost: 31_200, adds: 7800, risk: 20 }
const cheap: Way = { cost: 18_200, adds: 7800, risk: 50, harms: { playerId: 'bea', holdingId: 'x', what: "Bea's hotel next door loses bookings." } }
const flat = holding({ name: 'Flat above a chippy', cashflow: 26_000, worth: 130_000, mortgage: 0, quick: 91_000, ways: [proper, cheap] })
const bea = player({ id: 'bea', name: 'Bea' })
const owner = (patch: Partial<Player> = {}) => player({ ring: 'outer', cash: 20_000, outerIncome: 26_000, holdings: [flat], ...patch })
const words = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ')
const accounts = (me: Player, patch: Partial<GameState> = {}) => renderToStaticMarkup(<Accounts state={state([me, bea], { phase: 'roll', ...patch })} me={me} act={() => {}} busy={false} />)
const sheet = (thing: Holding, me = owner()) => renderToStaticMarkup(
  <HoldingSheet holding={thing} state={state([me, bea], { phase: 'roll' })} me={me} busy={false} onClose={() => {}} onImprove={() => {}} onSell={() => {}} />)

describe('what a player owns in The Good Life', () => {
  it('leads from each thing to what may be done with it', () => {
    const page = accounts(owner())
    expect(words(page)).toContain('Flat above a chippy £130,000 Pays £26,000 each payday Do it up or sell')
    expect(page).toContain('aria-label="Do it up or sell: Flat above a chippy"')
  })
  it('has no controls that would be refused, and says when there will be some', () => {
    for (const [patch, why] of [[{ turnId: 'bea' }, "It is Bea's turn. You can do things up or sell them on yours, before you roll."], [{ phase: 'card' }, 'You have rolled.']] as const) {
      const page = accounts(owner(), patch)
      expect(page).not.toContain('Do it up or sell<')
      expect(words(page)).toContain(why)
    }
    expect(accounts(owner({ holdings: [{ ...flat, quick: undefined, ways: undefined }] }))).not.toContain('aria-haspopup')
  })
  it('keeps a place to say what was sold when nothing is left', () => {
    const page = accounts(owner({ holdings: [], outerIncome: 0 }))
    expect(page).toContain('role="status"')
    expect(words(page)).toContain('Only your cash, so far.')
    expect(words(accounts(owner({ holdings: [], home: 200_000 })))).not.toContain('Only your cash')
  })
  it('names the job that keeps others waiting', () => {
    const working = { ...flat, id: 'w', name: 'Offices', ways: undefined, works: { level: 1, started: 1, left: 2 } }
    const page = words(accounts(owner({ holdings: [working, { ...flat, ways: undefined }] })))
    expect(page).toContain('nothing else can be started until Offices is finished')
    expect(page).toContain('Being done up. It should be finished in 2 paydays.')
  })
  it('counts mortgages, what is still owed, and what is kept for a bad day', () => {
    const page = words(accounts(owner({ holdings: [{ ...flat, mortgage: 50_000 }], owing: 9000, cover: true, builder: true })))
    for (const said of ['Total with cash £150,000', 'Of that, owed on mortgages £50,000', 'You still owe £9,000.', 'Paid-up cover', 'best builder']) expect(page).toContain(said)
    expect(words(accounts(owner()))).not.toMatch(/mortgages|still owe|sleeve/)
  })
})

describe('the sheet for one thing', () => {
  it('names who a cheap job hurts, and keeps one out of reach in its place', () => {
    const page = sheet(flat)
    expect(words(page)).toMatch(/Do it properly £31,200 Adds £7,800 .* It hurts nobody else\. You are £11,200 short\./)
    expect(words(page)).toMatch(/Do it for less £18,200 .* Bea's hotel next door loses bookings\. Bea could take you to court over it\./)
    expect(page.match(/aria-disabled="true"/g)).toHaveLength(1)
    expect(words(page)).toContain('Sell for £91,000')
  })
  it('promises a better offer only for what buyers call about', () => {
    const buyer = 'a buyer may turn up and pay more'
    expect(words(sheet(flat))).toContain(buyer)
    expect(words(sheet({ ...flat, kind: 'business' }))).toContain(buyer)
    for (const kind of ['hotel', 'shares'] as const) expect(words(sheet({ ...flat, kind }))).not.toContain(buyer)
  })
  it('says that growing a business does not raise a quick sale at once', () => {
    const wait = 'a quick sale brings in no more for it until you have had a payday'
    expect(words(sheet({ ...flat, kind: 'business' }))).toContain(wait)
    expect(words(sheet(flat))).not.toContain(wait)
  })
  it('shows only what the server has priced', () => {
    expect(words(sheet({ ...flat, ways: undefined }))).not.toMatch(/Do it|overrun/)
    expect(words(sheet({ ...flat, quick: undefined }))).not.toContain('Sell')
    expect(words(sheet({ ...flat, tied: true }))).not.toContain('Sell')
  })
})

describe('arriving in The Good Life', () => {
  const carried = { paid: 26_000, cleared: 400, loans: ['Car finance'] }
  const panel = (me: Player) => words(renderToStaticMarkup(<TheMove state={state([me], { phase: 'roll', turnNo: 7 })} me={me} />))
  it('sums up what came too', () => {
    const page = panel(owner({ escapedTurn: 7, carried }))
    expect(page).toMatch(/The first, £26,000, has paid off the £400 you owed \(Car finance\)\..*1 property £26,000 Each payday.*£26,000/)
    expect(page).not.toContain('Your old loans and monthly expenses are gone')
  })
  it('is over by the next turn', () => {
    expect(panel(owner({ escapedTurn: 3 }))).not.toContain('Welcome to The Good Life')
  })
})
