import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import { money } from '../../net/money'
import type { Card, Month, Player } from '../../net/protocol'
import { Guided } from '../guide/Guided'
import { Offers, OfferWords } from '../haggling/Offers'
import { monthOf } from '../logic/cardMoney'
import { card, player, state } from '../logic/testState'
import { OnTable } from '../table/stages/testCard'

vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

const month = (takings: number, ...out: number[]): Month => ({ in: [{ name: 'Takings', amount: takings }], out: ['Mortgage', 'Staff', 'Stock'].map((name, i) => ({ name, amount: out[i] })) })
const cafe: Partial<Card> = { kind: 'business', class: 'cafe', title: 'Cafe', body: 'Tea.', seller: 'Nobody says much.', offers: [81_000, 76_500], price: 90_000, worth: 90_000, mortgage: 58_000, cost: 32_000 }
const good = card({ ...cafe, cashflow: 1950, month: month(9750, 290, 4150, 3360) })
const bad = card({ ...cafe, cashflow: -1375, month: month(1650, 400, 1830, 795) })

const html = (shown: Card, me: Player) => {
  const props = { card: shown, state: state([me], { card: shown }), me, act: () => {}, busy: false }
  return renderToStaticMarkup(<Guided value><OnTable {...props} /><OfferWords {...props} /><Offers {...props} whenSettled={(press) => press()} goTo={null} onBack={() => {}} /></Guided>)
}
const traded = (shown: Card, takes: number): Card => ({ ...shown, trade: { turnover: 30_000, customers: 'public', takes } })
const people = { rich: player({ cash: 90_000 }), 'with little left': player({ cash: 36_000 }), 'short of it': player({ cash: 27_000, finances: { passive: 0, income: 4200, expenses: 1000, cashflow: 3200 } }) }

it.each(Object.entries(people))('tells a good deal and a bad one apart by nothing but the figures, for somebody %s', (_, me) => {
  const bare = (shown: Card) => html(shown, me).replace(/£[\d,]+/g, '£')
  expect(bare(good)).toBe(bare(bad))
  for (const vat of [{ registered: true }, { late: {} }, { split: true }]) {
    const trading = (shown: Card, takes: number) => html(traded(shown, takes), { ...me, vat: vat as Player['vat'] }).replace(/£[\d,]+/g, '£')
    expect(trading(good, 330)).toBe(trading(bad, 0))
  }
})

it.each(Object.entries(people))('never says what a deal comes to before it is bought, for somebody %s', (_, me) => {
  const loan = 500 // for the last of them
  for (const shown of [good, bad, { ...good, offers: undefined }, { ...bad, offers: undefined }]) {
    const sum = shown.cashflow!
    for (const said of [sum, sum - loan, sum + me.finances.cashflow, sum + me.finances.cashflow - loan]) expect(html(shown, me)).not.toContain(`${money(Math.abs(said))}<`)
    expect(html(shown, me)).not.toMatch(/[Cc]osts you £|[Pp]ays you £|would (cover|lose)|more than it pays|[+-]£/)
  }
})

it('says it once it is', () => {
  const me = people.rich
  for (const [shown, said] of [[good, '+£1,950'], [bad, '-£1,375']] as const) {
    const page = html({ ...shown, offers: undefined, taken: true }, me)
    expect(page).toContain(said)
    expect(page).toMatch(/It (pays|costs) you £1,/)
  }
})

it('adds up, with VAT for whoever is registered', () => {
  const comes = ({ in: brings, out }: Month) => brings.reduce((sum, { amount }) => sum + amount, 0) - out.reduce((sum, { amount }) => sum + amount, 0)
  for (const shown of [good, bad, { ...bad, month: undefined }]) expect(comes(monthOf(shown, people.rich)!)).toBe(shown.cashflow)
  const registered = player({ vat: { registered: true } as Player['vat'] })
  expect(comes(monthOf({ ...good, trade: { turnover: 117_000, customers: 'public', takes: 330 } }, registered)!)).toBe(1620)
  expect(monthOf(card({ kind: 'splurge', cost: 100 }), registered)).toBeNull()
})

it('says the same in the parts and the whole for somebody who pays VAT', () => {
  const page = html({ ...traded(good, 330), offers: undefined, taken: true }, { ...people.rich, vat: { registered: true } as Player['vat'] })
  expect(page).toContain('+£1,620')
  expect(page).toContain('It pays you £1,620 a month.')
})

it('warns of a payday that could not be met, and only of that', () => {
  const warned = 'which is not enough for your next payday.'
  const me = (cash: number) => player({ cash, finances: { passive: 0, income: 2000, expenses: 1900, cashflow: 100 } })
  expect(html({ ...bad, offers: undefined }, me(33_000))).toContain(`Leaves you £1,000, ${warned}`)
  expect(html({ ...bad, offers: undefined }, me(33_500))).toContain('Leaves you £1,500, and your next payday would bring a fresh start.')
  expect(html({ ...bad, offers: undefined }, me(40_000))).not.toContain('payday')
  expect(html({ ...good, offers: undefined }, me(33_000))).not.toContain(warned)
})
