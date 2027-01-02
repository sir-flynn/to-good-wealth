import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import type { Card, GameState, Player, VAT } from '../../net/protocol'
import { arrivalLines } from '../logic/arrival'
import { isPlayedFor, missedNews } from '../logic/away'
import { card, player, state } from '../logic/testState'
import { paydayCost } from '../logic/runway'
import { vatStanding } from '../logic/vat'
import { Statement } from '../money/Statement'
import { TheMove } from '../turn/testMove'
import { Cards } from '../table/stages/dealt'

vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

beforeAll(Cards.fetch) // which a game does as it opens

const words = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ').replace(/ ([,.])/g, '$1').trim()
const markup = (node: ReactNode) => renderToStaticMarkup(node)
const vat = (patch: Partial<VAT> = {}): VAT => ({ turnover: 71_000, line: 90_000, trades: [], ...patch })
const bea = player({ id: 'bea', name: 'Bea' })
const panel = (it: Card, me = player(), patch: Partial<GameState> = {}) => words(markup(<TheMove state={state([me, bea], { card: it, ...patch })} me={me} />))
const roll = (me: Player) => words(markup(<TheMove state={state([me, bea], { phase: 'roll' })} me={me} />))
const money = (me: Player) => markup(<Statement state={state([me, bea], { phase: 'roll' })} me={me} onClose={() => {}} />)

describe('the gauge', () => {
  it('shows how near the line is, in words as well', () => {
    const page = money(player({ vat: vat() }))
    expect(words(page)).toContain('Turnover a year ? £71,000 of £90,000')
    expect(words(page)).toContain('£19,000 below the line for VAT.')
    expect(page).toContain('aria-label="Of the line for VAT: 78%"')
  })
  it('stops being a gauge once they are registered', () => {
    const page = money(player({ vat: vat({ turnover: 120_000, registered: true }) }))
    expect(words(page)).toContain('Turnover a year ? £120,000 You are registered for VAT.')
    expect(page).not.toContain('Of the line for VAT')
  })
  it('never runs past its end', () => {
    expect(money(player({ vat: vat({ turnover: 300_000 }) }))).toContain('width:100%')
  })
  it('says nothing to somebody without a business', () => {
    expect(words(money(player()))).not.toContain('Turnover')
  })
  it('has something to say wherever they stand', () => {
    expect(vatStanding(vat({ turnover: 95_000 }))).toContain('Over the line')
    expect(vatStanding(vat({ small: 1 }))).toBe('Staying small, for 1 more payday.')
    expect(vatStanding(vat({ turnover: 95_000, split: true }))).toContain('On paper, it is two businesses.')
  })
})

describe('a question about VAT', () => {
  const asked = card({
    kind: 'tax', vat: 'early', title: 'Business is good', body: 'It is a cliff, not a slope.',
    tax: { answers: ['Put prices up a little', 'Win business customers', 'Carry on as you are'], costs: [0, 4000, 0], notes: ['£44 less a month', '£4,000, and a slow spell', 'Nothing changes today'] },
  })
  it('says what each answer means, and not that it is free', () => {
    const page = panel(asked)
    expect(page).toContain('Put prices up a little. £44 less a month')
    expect(page).toContain('Win business customers. £4,000, and a slow spell, £1,000 short')
    expect(page).not.toContain('Free')
  })
  it('keeps it from an onlooker', () => {
    const page = panel(asked, player(), { turnId: 'bea', waiting: ['bea'] })
    expect(page).toContain('This is between Bea and whoever came to see them.')
    expect(page).not.toMatch(/Business is good|Carry on as you are|cliff|£/)
  })
})

describe('a business on a card', () => {
  const cafe = card({ kind: 'business', class: 'cafe', title: 'Station cafe', price: 90_000, worth: 90_000, cost: 2_000, cashflow: 1_500, trade: { turnover: 90_000, customers: 'public', total: 161_000 } })
  it('says what it takes in, from whom, and what that would do', () => {
    const page = panel(cafe, player({ vat: vat() }))
    for (const part of ['Turnover a year ? £90,000', 'Customers ? The public', 'With your other businesses £161,000', 'past £90,000 a year, where you have to register for VAT']) expect(page).toContain(part)
  })
  it('says what VAT would take from somebody registered', () => {
    const page = panel({ ...cafe, trade: { ...cafe.trade!, takes: 255 } }, player({ vat: vat({ registered: true }) }))
    expect(page).toContain('VAT would take £255 a month')
    expect(page).toContain('What it costs £0 VAT £255') // on the face of it, with what else goes out
    expect(page).not.toContain('where you have to register')
  })
})

describe('VAT that is still in the till', () => {
  const split = vat({ turnover: 120_000, split: true, inTill: 340 })
  const finances = { ...player().finances, passive: 1_501, expenses: 2_000, cashflow: -140 }
  it('is no part of what a new business brings in, and its card says so', () => {
    const cafe = card({ kind: 'business', class: 'cafe', title: 'Station cafe', price: 90_000, worth: 90_000, cost: 500, cashflow: 550, trade: { turnover: 33_000, customers: 'public', total: 153_000, takes: 93 } })
    const page = panel(cafe, player({ vat: split, finances }))
    expect(page).toContain('Your passive income covers 75% of your expenses.')
    expect(page).toContain('£93 of what it brings in is VAT, which is not yours.')
    expect(page).toContain('VAT in that, which is not yours £93 a month')
    expect(page).not.toContain('get you out of The Grind')
    expect(page).not.toContain('where you have to register')
  })
  it('covers a short payday', () => {
    expect(paydayCost(player({ vat: split, finances }))).toBe(0)
    expect(paydayCost(player({ finances }))).toBe(140)
  })
})

it('offers no loan for the one answer that is a crime', () => {
  const tax = { answers: ['Register today', 'Leave it in the drawer', 'Split it in two, on paper'], costs: [0, 0, 400], notes: ['VAT takes £340', 'It adds up', '£400 for a second sign'] }
  const poor = player({ cash: 100 })
  expect(panel(card({ kind: 'tax', vat: 'early', title: 'Business is good', tax }), poor)).toMatch(/borrow/i)
  const page = panel(card({ kind: 'tax', vat: 'due', title: 'Over the line', tax }), poor)
  expect(page).toContain('£300 short')
  expect(page).not.toMatch(/borrow/i)
})

describe('registering late', () => {
  const late = { owed: 340, penalty: 68, monthly: 71, next: 408, left: 3 }
  it('can be put right before a roll', () => {
    expect(roll(player({ vat: vat({ late }) }))).toContain('You have yet to register for VAT £408 today, and £408 more at your next payday.')
  })
  it('is told once it is over, before the next roll', () => {
    expect(roll(player({ vat: vat({ registered: true, news: { title: 'Two signs, one till', body: 'The tills were counted.' } }) }))).toContain('Two signs, one till The tills were counted.')
  })
  it('is settled on the way into The Good Life', () => {
    expect(arrivalLines(player({ ring: 'outer' }), { paid: 1, cleared: 0, loans: [], vat: 'Nobody ever asked.' })).toContain('Nobody ever asked.')
  })
  it('is done for somebody away, who is told', () => {
    const missed = { turns: 0, offers: [], before: 1, after: 1, vat: true }
    expect(missedNews(missed)).toContain('Your businesses were registered for VAT for you, because it was due.')
    expect(isPlayedFor(player({ playedFor: true }), 3)).toBe(true) // which the server says for this alone too
  })
})

it('calls a squeezed till what it is, and not something broken', () => {
  const repair = { answers: ['Pay it', 'Ask for a little time', 'Leave it'], costs: [80, 40, 0], outcome: { chosen: 2, result: 'worse' as const, text: 'The envelope is shut.' } }
  const page = panel(card({ kind: 'repair', vat: 'squeeze', title: 'The VAT is due', taken: true, repair }), player({ ring: 'outer' }))
  expect(page).toContain('The business is short of money now')
  expect(page).not.toContain('mended')
})
