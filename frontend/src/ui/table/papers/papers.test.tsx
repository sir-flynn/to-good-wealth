import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import type { Card, GameState, Player } from '../../../net/protocol'
import { card, holding, player, state } from '../../logic/testState'
import { BillForm } from '../forms/bill'
import { LetterForm } from '../forms/letter'
import { PaydayForm } from '../forms/payday'
import { ReportForm } from '../forms/report'
import { paySlip } from './Payday'
import { fetchPapers } from './usePapers'

vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

const words = (node: ReactNode) => renderToStaticMarkup(node).replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ').replace(/ ([,.])/g, '$1').trim()
const draw = (Form: typeof BillForm, it: Card, me: Partial<Player> = {}, patch: Partial<GameState> = {}) => {
  const mine = player(me)
  return words(<Form card={it} state={state([mine, player({ id: 'bea', name: 'Bea' })], { card: it, ...patch })} me={mine} act={() => {}} busy={false} />)
}
const roll = (patch: object) => ({ playerId: 'me', seq: 1, dice: [1], ring: 'inner', from: 0, to: 1, ...patch }) as never

it('draws the card of before while the papers are on their way, with all that it says', () => {
  expect(draw(BillForm, card({ kind: 'bill', title: 'The boiler', body: 'It has opinions.', cost: 650 }))).toMatch(/The boiler.*It has opinions.*£650 already paid.*Continue$/)
})

describe('once the papers are here', () => {
beforeAll(fetchPapers)

describe('a bill', () => {
  const boiler = card({ kind: 'bill', title: 'The boiler', body: 'It has opinions.', cost: 650 })
  const paid = { cash: 2350, cashMoves: [{ change: -650, why: 'The boiler' }] }
  it('says what there was and what is left once it is paid, which it is already', () => {
    const page = draw(BillForm, boiler, paid)
    for (const part of ['It has opinions.', '£650', 'Cash £3,000', 'Once it is paid £2,350']) expect(page).toContain(part)
    expect(page).toMatch(/Carry on$/)
  })
  it('leaves out what there was, once something else has moved the cash', () => {
    expect(draw(BillForm, boiler, { cash: 9000, cashMoves: [...paid.cashMoves, { change: 6650, why: 'Shares' }] })).not.toContain('Once it is paid')
  })
  it('adds up with what insurance paid and the bank lent', () => {
    const page = draw(BillForm, { ...boiler, covered: 400 }, { ...paid, cash: 850 }, { lastRoll: roll({ borrowed: 1000 }) })
    for (const part of ['Cash £100', 'Insurance paid +£400', 'Borrowed +£1,000', 'Once it is paid £850', 'You had to borrow £1,000']) expect(page).toContain(part)
  })
  it('says what a change to every month is', () => {
    expect(draw(BillForm, card({ kind: 'baby', title: 'A new arrival', cashflow: -90 }))).toContain('£90 more to pay each month')
    expect(draw(BillForm, card({ kind: 'company', effect: 'shrink', about: 'Cafe', stage: 1, title: 'A rival', cashflow: -40, taken: true }))).toMatch(/£40 less each month.*Business Cafe Stage/)
  })
  it('thanks nobody for a sum of nothing', () => expect(draw(BillForm, card({ kind: 'baby', title: 'A full house', body: 'Three is plenty.' }))).not.toContain('£0'))
  it('has nothing to press for whoever looks on', () => expect(draw(BillForm, boiler, {}, { turnId: 'bea', waiting: ['bea'] })).not.toContain('Carry on'))
})

describe('a pay slip', () => {
  const me = player({ salary: 2000, tax: 200, living: 800, holdings: [holding({ name: 'Market stall', cashflow: 230 })], finances: { passive: 230, income: 2230, expenses: 1000, cashflow: 1230 } })
  const sum = (lines: { value: number }[]) => lines.reduce((all, { value }) => all + value, 0)
  it('names what pays, and both sides come to what stayed', () => {
    const { into, out } = paySlip(me, 1230)
    expect(into.map(({ label }) => label)).toEqual(['Salary', 'Market stall'])
    expect(sum(into) - sum(out)).toBe(1230)
  })
  it.each([5000, 1230, 0, -900])('adds up when %i stayed, whatever else there was', (stays) => {
    const { into, out } = paySlip(me, stays)
    expect(sum(into) - sum(out)).toBe(stays)
  })
  it('counts many things as one', () => {
    const many = { ...me, holdings: [1, 2, 3, 4].map((i) => holding({ id: `${i}`, name: `Flat ${i}`, cashflow: 10 })), finances: { ...me.finances, passive: 40 } }
    expect(paySlip(many, 1000).into.map(({ label }) => label)).toContain('Passive income')
  })
  it('says what was short', () => {
    expect(draw(PaydayForm, card({ kind: 'payday', title: 'Payday, technically', cashflow: -300 }), me)).toContain('Short by £300')
    expect(draw(PaydayForm, card({ kind: 'payday', title: 'Payday', cashflow: 1230 }), me)).toContain('Stays with you +£1,230')
  })
})

it('reports a fresh start with what went and what stays', () => {
  const page = draw(ReportForm, card({ kind: 'bill', title: 'The boiler', body: 'It has opinions.', cost: 650 }), { cash: 2000 }, { lastRoll: roll({ freshStart: { sold: ['Flat'], cleared: 5000, cash: 2000 } }) })
  for (const part of ['A fresh start', 'The boiler. It has opinions.', 'Your money ran out', 'Flat had to be sold', 'Cash to begin again £2,000']) expect(page).toContain(part)
})

describe('a letter from people', () => {
  const people = card({ kind: 'letter', title: 'The widow’s list', body: 'Somebody writes.', publicity: { answers: ['Put it right', 'Leave it'], costs: [1000, 0], problem: { group: 'tenants', name: 'Tenants', size: 2, why: 'you own a flat' } } })
  it('has no seal, and says who writes and why', () => {
    const page = draw(LetterForm, people)
    for (const part of ['Tenants To Marlowe', 'Somebody writes.', 'because you own a flat', 'Put it right', 'Leave it']) expect(page).toContain(part)
    expect(page).not.toMatch(/Ministry|Our reference|every patience/)
  })
  it('is no secret', () => expect(draw(LetterForm, people, {}, { turnId: 'bea', waiting: ['bea'] })).toContain('Somebody writes.'))
})
})
