import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeAll, expect, it, vi } from 'vitest'
import type { Mine, Player } from '../../net/protocol'
import { useGame } from '../../net/store'
import { holding, player, state } from '../logic/testState'
import { TableLayout } from './Layout'
import { Cards } from './stages/dealt'

let form = 'laptop'
vi.hoisted(() => {
  globalThis.matchMedia = ((query: string) => ({ get matches() { return /portrait/.test(query) ? form === 'upright' : /960/.test(query) ? form === 'laptop' : form !== 'upright' }, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

beforeAll(Cards.fetch) // which a game does as it opens
afterEach(() => { vi.unstubAllGlobals(); Object.assign(useGame.getInitialState(), { mine: null }) })

/** Each of the nine lines that stood beside the money on a laptop alone, by what it says. */
const LINES: [string, Partial<Player>, RegExp, Partial<Mine>?][] = [
  ['the car', { car: { ticking: true } as Player['car'] }, /The engine is ticking/],
  ['the hobby', { hobby: { id: 'bees', name: 'Beekeeping', monthly: 90, spent: 270, paydays: 3, gives: 'honey' } }, /Beekeeping: £90/],
  ['tax to come', { ministry: { untaxed: 1380, free: 1000, rate: 40, toCome: 152, pot: 60, saving: true, dueIn: 3 } }, /Tax to come: £152/],
  ['turnover', { vat: { turnover: 70_000, line: 90_000, trades: [] } }, /Turnover: £70,000/],
  ['hidden tax', {}, /does not know about £4,000/, { hidden: { things: [], tax: 4000, interest: 0, penalty: 0, total: 4000, later: 9000, laterPoints: 4 } }],
  ['your shares', { holdings: [holding({ kind: 'shares', class: 'JAM', name: 'Jam', qty: 5 })] }, /You hold shares in Jam at £21/],
  ['a bill and a contract from abroad', { contract: { rowId: 'r', title: 'Breakfast for two countries', each: 4000, base: 90_000, had: 8000 }, rowBill: { title: 'Quiet locks', dues: [500] } }, /Breakfast for two countries:.*Quiet locks\./],
  ['how long the cash lasts', { cash: 2000, finances: { passive: 0, income: 1000, expenses: 1500, cashflow: -500 } }, /You lose £500 a month/],
  ['why the cash changed', { cashMoves: [{ change: -4200, why: 'The boiler' }] }, /-£4,200 The boiler/],
]

for (const [name, width, height] of [['laptop', 1366, 768], ['upright', 390, 844], ['side', 844, 390]] as const) {
  it.each(LINES)(`${name}: still says %s on a turn`, (_, patch, words, mine) => {
    form = name
    vi.stubGlobal('innerWidth', width)
    vi.stubGlobal('innerHeight', height)
    const me = player(patch)
    Object.assign(useGame.getInitialState(), { mine: mine ?? null })
    const companies = [{ id: 'JAM', name: 'Jam', about: '', price: 21, reports: [] }]
    const page = renderToStaticMarkup(<TableLayout state={state([me, player({ id: 'bea', name: 'Bea' })], { phase: 'roll', companies })} me={me} moving={false} open={() => {}} />)
    const all = [page.replace(/<[^>]+>/g, ' '), ...[...page.matchAll(/aria-label="([^"]*)"/g)].map(([, label]) => label)].join(' ').replace(/\s+/g, ' ')
    expect(all).toMatch(words)
  })
}
