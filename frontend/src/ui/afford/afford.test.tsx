import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import type { Card, GameState, Listing, Player, Quote, Residency } from '../../net/protocol'
import { OnTable } from '../table/stages/testCard'
import { CoverQuote } from '../insurance/CoverQuote'
import { Offers, OfferWords } from '../haggling/Offers'
import { CompanyReport } from '../investor/CompanyReport'
import { card, holding, player, stamps, state } from '../logic/testState'
import { PartnerChoice } from '../romance/PartnerChoice'
import { Purchase } from './Purchase'

// The layouts ask the browser about its window as soon as they load.
vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

const idle = { act: () => {}, busy: false }
const markup = (node: ReactNode) => renderToStaticMarkup(node).replace(/&#x27;/g, "'")
const words = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').replace(/ ,/g, ',')
const page = (shown: Card, me: Player, patch: Partial<GameState> = {}) =>
  markup(<OnTable card={shown} state={state([me], { card: shown, ...patch })} me={me} {...idle} />)
const read = (...args: Parameters<typeof page>) => words(page(...args))

/** Buttons that say they cannot be used, by their words. */
const unavailable = (html: string) =>
  [...html.matchAll(/<button[^>]*aria-disabled="true"[^>]*>(.*?)<\/button>/g)].map(([, inside]) => words(inside).trim())

const earning = (cashflow: number) => ({ passive: 0, income: 2000, expenses: 1000, cashflow })
const garage = card({ kind: 'property', class: 'garage', title: 'A garage', price: 40_000, cost: 12_000, mortgage: 28_000, cashflow: 1100 })

describe('a price', () => {
  it('that is easily met is left alone', () => {
    const html = page(garage, player({ cash: 60_000 }))
    expect(unavailable(html)).toEqual([])
    expect(words(html)).not.toMatch(/short|You have|Borrow|Leaves you/)
    expect(words(html)).toContain('£12,000 to pay now')
  })

  it('that is only just met says what would be left', () => {
    expect(read(garage, player({ cash: 12_300 }))).toContain('Leaves you £300.')
    expect(read({ ...garage, cashflow: -400 }, player({ cash: 12_050, finances: earning(100) }))).toContain('Leaves you £50, which is not enough for your next payday.')
  })

  it('out of reach keeps its button and says why, beside a loan the bank would give', () => {
    const html = page(garage, player({ cash: 3600 }))
    expect(unavailable(html)).toEqual(['Buy it, £8,400 short'])
    for (const said of ['You have £3,600', '£8,400 short', 'Borrow £9,000, £900 a month until repaid', 'The loan adds £900 to what goes out each month.', 'Leave it']) expect(words(html)).toContain(said)
  })

  it('leaves the sum of a deal and its loan to the player, whichever way it comes out', () => {
    for (const cashflow of [1100, 700, -350]) {
      const said = read({ ...garage, cashflow }, player({ cash: 3600, finances: earning(2000) }))
      expect(said).toContain('The loan adds £900 to what goes out each month.')
      expect(said).not.toMatch(/£200|£1,250|more than it pays|after the loan|With the loan/)
    }
  })

  it('says what a loan and a business of their own come to, as that is no deal', () => {
    const grow = card({ kind: 'company', effect: 'grow', holdingId: 'h', about: 'Flat', cost: 12_000, cashflow: 700 })
    expect(read(grow, player({ cash: 3600, holdings: [holding()] }))).toContain('The loan costs £200 more than it pays.')
  })

  it('warns in one line about asking again too soon, and folds the reason away', () => {
    const credit = { score: 500, saved: 0, proven: false, cooling: 2, marks: [] }
    const html = page(garage, player({ cash: 11_500, credit }))
    expect(words(html)).toContain('Asking so soon hurts your credit.')
    expect(html).toContain('What is the harm in asking again?')
    expect(words(html)).not.toContain('You asked for a loan not long ago')
  })

  it('beyond what the bank would lend still has its loan, and says who lends it and what it would do', () => {
    const html = page(garage, player({ cash: 3600, finances: earning(450) }))
    expect(unavailable(html)).toEqual(['Buy it, £8,400 short'])
    for (const said of [
      'Borrow £9,000, £1,400 a month until repaid', '£5,000 is from One Question Loans.',
      'The loan adds £1,400 to what goes out each month.',
    ]) expect(words(html)).toContain(said)
  })

  it('that would leave somebody unable to meet their next payday says so, and not what the deal comes to', () => {
    const me = player({ cash: 7600, finances: earning(0) })
    expect(read(garage, me)).toMatch(/The bank will not lend this on your income\. One Question Loans will\. .*Borrow £5,000, £1,000 a month until repaid/)
    const short = read({ ...garage, cashflow: 200 }, me)
    expect(short).toContain('You could not pay for your next payday.')
    expect(page({ ...garage, cashflow: 200 }, me)).toContain('What is a payday you cannot pay for?')
    for (const said of [short, read({ ...garage, cashflow: 700 }, me)]) expect(said).not.toMatch(/You would lose|£300|£800/)
    expect(read({ ...garage, cashflow: 700 }, me)).not.toContain('next payday')
    expect(read(garage, player({ cash: 7600, finances: earning(0) }))).not.toMatch(/bad idea|should|careful/i)
  })

  it('beyond what anybody would lend keeps the button, which leads to why', () => {
    const html = page(garage, player({ cash: 1000, finances: earning(0) }))
    expect(unavailable(html)).toEqual(['Buy it, £11,000 short'])
    expect(words(html)).toContain('Everything you could borrow leaves you £5,000 short.')
    expect(words(html)).toContain('Borrow, £6,000 at most')
    const full = player({ cash: 1000, finances: earning(0), dear: { limit: 6000, room: 0, price: 200, past: [] } })
    expect(read(garage, full)).toMatch(/You have borrowed all that anybody will lend you\..*Borrow, you are at the limit/)
  })

  it('is nobody else\'s business', () => {
    const me = player({ cash: 10 })
    expect(read(garage, me, { turnId: 'bea', waiting: ['bea'] })).not.toMatch(/short|You have|Borrow/)
  })

  it('that came down after haggling is the one that counts', () => {
    const haggle = { asked: 44_000, offered: 38_000, answer: 'meet' as const, reply: 'Go on then.' }
    const html = page({ ...garage, haggle }, player({ cash: 11_500 }))
    expect(unavailable(html)).toEqual(['Buy it, £500 short'])
    expect(words(html)).toContain('Borrow £1,000, £100 a month until repaid')
    // With offers still to make, the full price stands with them, a turn of the card away.
    const me = player({ cash: 11_500 })
    const shared = { card: { ...garage, offers: [38_000] }, state: state([me]), me, ...idle }
    const turned = markup(<><OfferWords {...shared} /><Offers {...shared} whenSettled={(press) => press()} goTo={() => {}} onBack={() => {}} /></>)
    expect(unavailable(turned).map((said) => said.replace(/\s+/g, ' '))).toEqual(['Pay the full £40,000, £12,000 now . £28,000 mortgage, £500 short . Borrow £1,000, £100 a month .'])
    expect(words(turned)).toContain('Borrow £1,000, £100 a month until repaid')
    expect(words(turned)).toContain('The loan adds £100 to what goes out each month.')
  })

  it('of a share is for one of them', () => {
    const shares = card({ kind: 'shares', class: 'DRZL', price: 40, low: 5, high: 40 })
    const html = page(shares, player({ cash: 15 }))
    expect(unavailable(html)).toEqual(['Buy a share, £25 short'])
    expect(words(html)).toContain('You have £15')
    expect(read(shares, player({ cash: 400 }))).not.toContain('short')
  })

  it('of shares says what would be left once, for the number chosen', () => {
    const shares = card({ kind: 'shares', class: 'DRZL', price: 40, low: 5, high: 40 })
    const left = (me: Player) => read(shares, me).match(/Leaves you[^.]*\./g)
    expect(left(player({ cash: 75 }))).toEqual(['Leaves you £35 in cash.'])
    expect(left(player({ cash: 400, finances: earning(-500) }))).toEqual(['Leaves you £200 in cash, and payday takes £500.'])
  })

  it('tells somebody who loses money as it is that they do, in the same words for every deal', () => {
    const flat = { ...garage, cost: 11_500, cashflow: 0 }
    const borrowed = player({ cash: 13_000, finances: earning(-360) })
    for (const cashflow of [0, 100, -100]) expect(read({ ...flat, cashflow }, borrowed)).toContain('Leaves you £1,500, and you already lose £360 a month.')
    expect(read(flat, { ...borrowed, cash: 60_000 })).not.toContain('Leaves you')
  })

  it('of shares and companies has a way to borrow for more of them', () => {
    const shares = card({ kind: 'shares', class: 'DRZL', price: 40, low: 5, high: 40 })
    expect(read(shares, player({ cash: 400 }))).toContain('Borrow, £16,000 at most')
    const report = { title: '', body: '', price: 80, sales: 0, runway: 9, bosses: 0 as const, tone: 0 as const }
    const company = { id: 'c', name: 'Pop', about: '', price: 80, reports: [report] } as unknown as Listing
    const me = player({ cash: 500 })
    expect(words(markup(<CompanyReport company={company} state={state([me], { phase: 'roll' })} me={me} open {...idle} />))).toContain('Borrow, £16,000 at most')
  })

  it('leaves out the terms of a loan for the asking price while a lower one is being chosen', () => {
    const me = player({ cash: 3600, finances: earning(450) })
    const deal = (talking: boolean) => words(markup(<Purchase price={12_000} label="Buy it" onBuy={() => {}} state={state([me], { card: garage })} me={me} talking={talking} {...idle} />))
    expect(deal(false)).toContain('from One Question Loans')
    expect(deal(true)).not.toContain('from One Question Loans')
    expect(deal(true)).toContain('Borrow £9,000')
  })

  it('of a hotel stay is compared straight after the bill, which is given once', () => {
    const residency = { place: { name: 'Red Rock', category: 'hotel' }, nightly: 100, nights: 28, cost: 2800, fee: 3640, longest: 6, months: [], spent: 0, brought: 0 } as unknown as Residency
    const stay = card({ kind: 'residency', cost: 2800, residency })
    const html = page(stay, player({ cash: 100 }))
    expect(unavailable(html)).toEqual(['Move in, £2,700 short'])
    expect(words(html).match(/£2,800/g)).toHaveLength(1)
    expect(words(html)).toMatch(/£2,800 to pay now You have £100 £2,700 short/)
    expect(words(html)).toContain('The hotel\'s bill comes on top, from the second payday.')
    expect(read(stay, player({ cash: 60_000 }))).toContain('Move in, £2,800 a month')
    const losing = player({ cash: 3500, finances: earning(-300) })
    expect(read(stay, losing)).toContain('Leaves you £700.')
  })
})

describe('The Good Life', () => {
  const rich = player({ ring: 'outer', pos: 4, cash: 5_000_000, stamps: stamps(6) })
  const starbonne = card({ kind: 'dream', title: 'Starbonne', cost: 7_000_000 })

  it('has no loans, and says so', () => {
    const html = page(card({ kind: 'venture', cost: 6_000_000 }), rich)
    expect(unavailable(html)).toEqual(['Buy a stake, £1,000,000 short'])
    expect(words(html)).toContain('There are no loans in The Good Life.')
    expect(words(html)).not.toMatch(/Borrow|bank book/)
  })

  it('keeps a dream in sight until there is the cash and the stamps for it', () => {
    expect(unavailable(page(starbonne, rich))).toEqual(['Buy Starbonne, £2,000,000 short'])
    expect(read(starbonne, rich)).toContain('You still need 2 more stamps.')
    expect(unavailable(page(starbonne, { ...rich, cash: 7_000_000 }))).toEqual(['Buy Starbonne, 2 stamps short'])
    expect(unavailable(page(starbonne, { ...rich, cash: 7_000_000, stamps: stamps(8) }))).toEqual([])
  })
})

describe('a buyer', () => {
  it('for something that pays nothing says so, not that you would lose £0', () => {
    const me = player({ holdings: [holding({ cashflow: 0 })] })
    const said = read(card({ kind: 'market', class: 'flat', mult: 125 }), me)
    expect(said).toContain('It pays you nothing each month.')
    expect(said).not.toContain('£0 a month')
  })

  it('that nobody can sell to makes way for a fresh start', () => {
    const lastRoll = { seq: 1, playerId: 'me', dice: [4], ring: 'inner' as const, from: 0, to: 4, freshStart: { sold: ['A flat'], cleared: 9000, cash: 3500 } }
    const said = read(card({ kind: 'market', class: 'garage', mult: 125, title: 'A collector' }), player(), { lastRoll })
    expect(said).toMatch(/^ A collector Your money ran out, so you get a fresh start\./)
    expect(said).not.toContain('125%')
  })
})

describe('prices that are not on a card', () => {
  it('a check too dear to pay for', () => {
    const approach = { pays: 2700, fee: 100, clues: [] }
    const html = page(card({ kind: 'approach', title: 'Biscuit Coin', cost: 1800, approach }), player({ cash: 60 }))
    expect(unavailable(html)).toEqual(['Put in £1,800, £1,740 short', 'Check first, £100, £40 short'])
  })

  it('a wedding', () => {
    const sam = { name: 'Sam', job: 'vet', status: 'seeing' as const, since: 1, clues: [], wedding: 1000 }
    const me = player({ cash: 200 })
    const html = markup(<PartnerChoice state={state([me], { phase: 'roll' })} me={me} partner={sam} {...idle} />)
    expect(unavailable(html)).toEqual(['Marry Sam, £1,000, £800 short'])
    expect(words(html)).toContain('Borrow £1,000, £100 a month until repaid')
  })

  it('cover, which has to fit each month', () => {
    const quote: Quote = { plan: 'p', name: 'The Full House', about: '', print: '', for: 'a repair at home', premium: 45, months: 6, excess: 100, limit: 620, loss: 720, typical: 330, claims: 50, customers: 100 }
    const html = markup(<CoverQuote quote={quote} me={player({ finances: earning(20) })} open {...idle} />)
    expect(unavailable(html)).toEqual(['Take cover for £45 a month, £25 a month short'])
    expect(words(html)).toContain('Each payday leaves you £20')
  })

  it('a share in a company', () => {
    const report = { title: '', body: '', price: 80, sales: 0, runway: 9, bosses: 0 as const, tone: 0 as const }
    const company = { id: 'c', name: 'Pop', about: '', price: 80, reports: [report] } as unknown as Listing
    const me = player({ cash: 50 })
    const html = markup(<CompanyReport company={company} state={state([me], { phase: 'roll' })} me={me} open {...idle} />)
    expect(unavailable(html)).toEqual(['Buy a share, £30 short'])
  })
})
