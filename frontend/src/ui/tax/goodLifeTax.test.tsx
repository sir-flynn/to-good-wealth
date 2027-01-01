import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import type { Abroad, Card, GameState, Mine, Hidden, Listing, Player, Residency, Taxes } from '../../net/protocol'
import { card, holding, player, state } from '../logic/testState'
import { Accounts } from '../money/Accounts'
import { StayChoice } from '../residency/StayChoice'
import { TheMove } from '../turn/testMove'
import { CompanyReport } from '../investor/CompanyReport'
import { AskedAbout } from './HiddenAsked'
import { NotDeclared } from './HiddenColumn'
import { piecesOf } from '../logic/slips/homes'
import { Cards } from '../table/stages/dealt'

vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

beforeAll(Cards.fetch) // which a game does as it opens

const words = (node: ReactNode) => renderToStaticMarkup(node).replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ').replace(/ ([,.])/g, '$1').trim()
const taxes = (patch: Partial<Taxes> = {}): Taxes => ({ free: 3000, rate: 24, lowerRate: 18, ...patch })
const mill = holding({ id: 'mill', kind: 'business', name: 'A mill', worth: 800_000, mortgage: 0, qty: 1 })
const me = (patch: Partial<Player> = {}) => player({ ring: 'outer', cash: 500_000, holdings: [mill], taxes: taxes(), outerIncome: 400_000, finances: { passive: 400_000, income: 400_000, expenses: 0, cashflow: 400_000 }, ...patch })
const bea = player({ id: 'bea', name: 'Bea', ring: 'outer' })
const panel = (it: Card, patch: Partial<GameState> = {}, who = me()) => words(<TheMove state={state([who, bea], { card: it, ...patch })} me={who} />)
const accounts = (who: Player) => words(<Accounts state={state([who, bea], { phase: 'roll' })} me={who} act={() => {}} busy={false} />)

describe('selling in The Good Life', () => {
  it('shows the tax before the choice', () => {
    const page = panel(card({ kind: 'market', holdingId: 'mill', mult: 92, title: 'A buyer', sale: { gain: 403_000, free: 3000, tax: 96_000, net: 640_000 } }))
    expect(page).toContain('You get £640,000 after £96,000 tax.')
    expect(page).toContain('Sell for £640,000')
  })
  it('shows it on a float too', () => {
    const page = panel(card({ kind: 'company', effect: 'float', about: 'A mill', holdingId: 'mill', gain: 300_000, sale: { gain: 100_000, free: 3000, tax: 23_280, net: 276_720 } }))
    expect(page).toContain('It raises £300,000 in cash. You get £276,720 after £23,280 tax.')
  })
})

describe('the stock market', () => {
  const report = { title: '', body: '', price: 30, sales: 0, runway: 9, bosses: 0 as const }
  const company = { id: 'c', name: 'Pop', about: '', price: 30, reports: [report] } as unknown as Listing
  const stake = holding({ id: 's', kind: 'shares', class: 'c', name: 'Pop', qty: 10_000, mortgage: 0, price: 30, worth: 30, quick: 252_720, quickTax: 47_280, base: 100_000 })
  const market = (who: Player) => words(<CompanyReport company={company} state={state([who, bea], { phase: 'roll' })} me={who} open act={() => {}} busy={false} />)
  it('says what is left after tax, before anybody sells', () => {
    const page = market(me({ holdings: [stake] }))
    expect(page).toContain('You get £252,720 after £47,280 tax.')
    expect(page).toContain('Sell 10,000 Pop for £252,720')
  })
  it('has no tax in The Grind', () => {
    const page = market(player({ holdings: [stake] }))
    expect(page).toContain('Sell 10,000 Pop for £300,000')
    expect(page).not.toContain('tax')
  })
})

describe('somebody with an idea about tax', () => {
  const advice = card({ kind: 'tax', title: 'A very clever arrangement', body: 'It has, he says, been approved by the Ministry.', tax: { answers: ['Send it round', 'Keep your money at home'], costs: [40_000, 0] } })
  it('is answered like anybody else, and nothing says which kind they are', () => {
    const page = panel(advice)
    expect(page).toContain('Send it round. £40,000')
    expect(page).toContain('Keep your money at home. Free')
    expect(page).not.toMatch(/scheme|avoid|evasion/i)
  })
  it('is heard out by everybody else, who see whether the answer was yes', () => {
    const watched = (patch = {}) => panel({ ...advice, ...patch }, { turnId: 'bea', waiting: ['bea'] })
    expect(watched()).toContain('A very clever arrangement Somebody has an idea about tax for Bea.')
    expect(watched({ taken: true, tax: { ...advice.tax!, outcome: { chosen: 0, result: 'joined', text: 'A van comes.' } } })).toContain('Bea chose: send it round.')
    expect(watched()).not.toMatch(/he says|£40,000/)
  })
})

describe('the balance sheet', () => {
  it('says that a payday comes after tax, and what planning adds', () => {
    const page = accounts(me({ taxes: taxes({ saves: 80_000 }), finances: { passive: 400_000, income: 480_000, expenses: 0, cashflow: 480_000 } }))
    expect(page).toContain('Each payday, after tax')
    expect(page).toContain('Saved by planning £80,000')
    expect(page).toContain('Income £480,000')
  })
  it('says what there is to know before selling', () => {
    const page = accounts(me({ taxes: taxes({ free: 1200, losses: 50_000, lower: 1_000_000 }) }))
    for (const part of ['Free this year £1,200', 'Losses to set against gains £50,000', 'At 18%, on a business you have had for two years £1,000,000']) expect(page).toContain(part)
  })
})

it('reads a letter that wants nothing before the roll', () => {
  const who = me({ taxes: taxes({ news: { title: 'The Ministry has looked, and moved on', body: 'This time it stands.' } }) })
  expect(words(<TheMove state={state([who, bea], { phase: 'roll' })} me={who} />)).toContain('This time it stands.')
})

describe('something the Ministry does not know', () => {
  const hidden = (patch: Partial<Hidden> = {}): Hidden => ({ things: ['Nobody need know'], tax: 180_000, interest: 3600, penalty: 36_000, total: 219_600, later: 309_600, named: true, laterPoints: 12, ...patch })
  const column = (patch: Partial<Hidden> = {}, game: Partial<GameState> = {}) => <NotDeclared hidden={hidden(patch)} state={state([me(), bea], { phase: 'roll', ...game })} me={me({ cash: 200_000 })} act={() => {}} busy={false} />
  it('can be put right from the balance sheet, with what that costs and what waiting may', () => {
    const page = words(column())
    for (const part of ['“Nobody need know”. Only you can see this.', 'Tax £180,000', 'Penalty £36,000', 'To tell it today £219,600', 'that is £309,600, and your name in public. It also takes 12 points off your reputation.', 'costs more, in money and in reputation', 'comes out of your next payday', 'Tell the Ministry, for £219,600']) expect(page).toContain(part)
  })
  it('waits for their own turn', () => {
    expect(words(column({}, { turnId: 'bea' }))).toContain('You can tell it on your own turn.')
    expect(renderToStaticMarkup(column({}, { turnId: 'bea' }))).toMatch(/<button[^>]*disabled/)
  })
  it('is asked about before a roll', () => {
    expect(words(<AskedAbout hidden={hidden({ asking: true })} act={() => {}} busy={false} />)).toContain('The Ministry has a question It would like to know about £180,000 of tax.')
    expect(words(column({ asking: true, points: 4 }))).toContain('at your next payday it will look')
    expect(words(column({ asking: true, points: 4 }))).toContain('Off your reputation 4 points')
    expect(words(column())).not.toContain('Off your reputation')
  })
  it('is never quite forgotten', () => {
    const who = me()
    expect(piecesOf(state([who], { phase: 'roll' }), who, { hidden: hidden() } as Mine).find(({ name }) => name === 'hidden')?.words).toContain('You can tell it, in your bank book.')
  })
})

describe('living somewhere else', () => {
  const abroad = (patch: Partial<Abroad> = {}): Abroad => ({ place: 'the Isle of Considerable Discretion', costs: 20_000, brings: 30_000, days: 45, limit: 90, left: 3, due: 96_000, year: 2, ...patch })
  const away = (patch: Partial<Abroad> = {}) => me({ taxes: taxes({ abroad: abroad(patch) }), finances: { passive: 400_000, income: 430_000, expenses: 20_000, cashflow: 410_000 } })
  it('shows the days, the paydays, what each brings and the way home', () => {
    const page = accounts(away())
    for (const part of ['You live on the Isle of Considerable Discretion', 'Days in Britain this year 45 of 90', 'owing nothing 3 paydays', 'Come home, and pay £96,000', 'Less tax, living abroad £30,000', 'Living abroad -£20,000']) expect(page.replace(/[−–]/g, '-')).toContain(part)
    expect(accounts(away({ left: 0, due: 0 }))).toMatch(/Come home(?!,)/)
  })
  it('says what a visit to Britain would use, before it is accepted', () => {
    const visit = card({ kind: 'visit', title: 'A pier', cost: 1000, days: 45 })
    expect(panel(visit, {}, away())).toContain('it uses 45 of the 45 days you have left')
    expect(panel(visit, {}, away({ days: 90 }))).toContain('one visit too many. You would count as living there again, and owe £96,000 in tax.')
  })
  const place = { id: 'x', name: 'A hotel', category: 'hotel', lat: 51.5, lng: 0 } as unknown as Residency['place']
  const suite: Residency = { place, nightly: 1000, nights: 30, cost: 30_000, fee: 0, longest: 6, months: [{ text: 'Quiet.', brought: 0 }], spent: 30_000, brought: 0 } as Residency
  it('says that a suite in Britain uses days at every payday', () => {
    const offer = card({ kind: 'residency', title: 'A hotel', cost: 30_000, days: 45, place, residency: suite })
    expect(panel(offer, {}, away({ days: 0, limit: 45 }))).toContain('it uses 45 of the 45 days you have left there this year, and 45 more at each payday you stay. Check out before your next payday, or you count as living there again, and owe £96,000 in tax.')
    expect(panel(offer, {}, away({ days: 0, year: 4 }))).toContain('Check out before you have had 2 more paydays, or you count as living there again, and owe £96,000 in tax.')
    expect(panel(offer, {}, away({ days: 0, year: 1 }))).toContain('Check out before you have had 3 more paydays, or you count as living there again.')
  })
  it('says it again to somebody who is staying', () => {
    expect(accounts(away({ days: 90, suite: 45 }))).toContain('each payday there uses 45 days. Check out before your next payday')
    expect(words(<StayChoice stay={suite} abroad={abroad({ days: 45, suite: 45, year: 4 })} onStay={() => {}} act={() => {}} busy={false} />)).toContain('Check out before you have had 2 more paydays')
    expect(accounts(away())).not.toContain('Your hotel')
  })
  it('is no tax on a sale, unless they come home too soon', () => {
    expect(panel(card({ kind: 'market', holdingId: 'mill', mult: 92, sale: { gain: 403_000, free: 3000, tax: 0, net: 736_000, away: 96_000 } }), {}, away())).toContain('You live abroad, so there is no tax. If you come home too soon, there is £96,000.')
  })
})
