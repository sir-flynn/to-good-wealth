import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import type { Card, GameState, Player, Taxes } from '../../net/protocol'
import { card, holding, player, state } from '../logic/testState'
import { Accounts } from '../money/Accounts'
import { ActionPanel } from '../turn/ActionPanel'

vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

const words = (node: ReactNode) => renderToStaticMarkup(node).replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ').replace(/ ([,.])/g, '$1').trim()
const taxes = (patch: Partial<Taxes> = {}): Taxes => ({ free: 3000, rate: 24, lowerRate: 18, ...patch })
const mill = holding({ id: 'mill', kind: 'business', name: 'A mill', worth: 800_000, mortgage: 0, qty: 1 })
const me = (patch: Partial<Player> = {}) => player({ ring: 'outer', cash: 500_000, holdings: [mill], taxes: taxes(), outerIncome: 400_000, finances: { passive: 400_000, income: 400_000, expenses: 0, cashflow: 400_000 }, ...patch })
const bea = player({ id: 'bea', name: 'Bea', ring: 'outer' })
const panel = (it: Card, patch: Partial<GameState> = {}, who = me()) => words(<ActionPanel state={state([who, bea], { card: it, ...patch })} me={who} moving={false} />)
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

describe('somebody with an idea about tax', () => {
  const advice = card({ kind: 'tax', title: 'A very clever arrangement', body: 'It has, he says, been approved by the Ministry.', tax: { answers: ['Send it round', 'Keep your money at home'], costs: [40_000, 0] } })
  it('is answered like anybody else, and nothing says which kind they are', () => {
    const page = panel(advice)
    expect(page).toContain('Send it round. £40,000')
    expect(page).toContain('Keep your money at home. Free')
    expect(page).not.toMatch(/scheme|avoid|evasion/i)
  })
  it('is heard out by everybody else', () => {
    expect(panel(advice, { turnId: 'bea', waiting: ['bea'] })).toContain('Bea was told: “It has, he says, been approved by the Ministry.”')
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
  expect(words(<ActionPanel state={state([who, bea], { phase: 'roll' })} me={who} moving={false} />)).toContain('This time it stands.')
})
