import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import type { Card, GameState, Player } from '../../net/protocol'
import { card, player, stamps, state } from '../logic/testState'
import { FORMS } from '../table/forms'
import { formOf } from '../logic/formOf'
import { Backing } from '../closing/Backing'

vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

const bea = player({ id: 'bea', name: 'Bea', ring: 'outer', cash: 123_456 })
function page(it: Card, me: Player = player(), patch: Partial<GameState> = {}) {
  const now = state([me, bea], { card: it, ...patch })
  const Form = FORMS[formOf(it, now)]
  const html = renderToStaticMarkup(<Form card={it} state={now} me={me} act={() => {}} busy={false} />)
  return { html, words: html.replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ').replace(/ ([,.])/g, '$1'), buttons: html.match(/class="button [^"]*"/g) ?? [] }
}
const theirs = { turnId: 'bea', waiting: ['bea'] }

const place = (category: 'restaurant' | 'hotel') => ({ id: 'p', name: 'The Grove', category, lat: 0, lng: 0 })
const dinner = card({ kind: 'splurge', title: 'The Grove', body: 'Phone away.', cost: 180, place: place('restaurant') })
const stay = card({ kind: 'residency', title: 'The Grove', body: 'Three firms meet here.', cost: 1600, place: place('hotel'), residency: { place: place('hotel'), nightly: 400, nights: 4, cost: 1600, fee: 2800, longest: 6, months: [], spent: 0, brought: 0 } })
const giving = card({ kind: 'giving', title: 'Give a little back', body: 'A tenth.', cost: 680, gift: 850 })
const dream = card({ kind: 'dream', title: 'Starbonne', body: 'All that is left is to say yes.', cost: 7_000_000 })
const ready = player({ ring: 'outer', pos: 4, cash: 8_000_000, stamps: stamps(8) })
const ASKED: [string, Card, Player][] = [['an evening out', dinner, player()], ['a stay', stay, player()], ['a cause', giving, player()], ['a dream', dream, ready]]

it.each(ASKED)('makes yes and no look alike: %s', (_, it, me) => {
  const { buttons } = page(it, me)
  expect(buttons).toHaveLength(2)
  expect(buttons.join()).not.toContain('button-primary')
})

it.each(ASKED)('has one thing to press once it is settled: %s', (_, it, me) => {
  const { buttons, words } = page({ ...it, taken: true }, me)
  expect(buttons).toHaveLength(1)
  expect(buttons[0]).toContain('button-primary')
  expect(words).toContain('Carry on')
})

it.each(ASKED)('shows whoever looks on what it costs and whose it is, and asks nothing of them: %s', (_, it) => {
  for (const taken of [false, true]) {
    const { buttons, words } = page({ ...it, taken }, player({ cash: 98_765 }), theirs)
    expect(buttons).toHaveLength(0)
    expect(words).toContain("Bea's card")
    expect(words).toContain(`£${it.cost!.toLocaleString('en-GB')}`)
    expect(words).not.toMatch(/98,765|123,456|short|Borrow|It is up to you|Leaves you/)
    expect(/Bea (went|has moved in|gave it|won their dream)/.test(words)).toBe(taken)
  }
})

it('gives the words of a stay, which are the clue, before any figure', () => {
  const { words } = page(stay)
  expect(words.indexOf('Three firms meet here.')).toBeLessThan(words.indexOf('£1,600'))
  for (const said of ['4 nights at £400', 'The longest stay 6 months', 'Move in, £1,600 a month', 'Go home']) expect(words).toContain(said)
})

it('tells what a payday brought when a card came in its place', () => {
  expect(page({ ...dinner, cashflow: 900 }).words).toContain('Your payday: £900 came in.')
  expect(page({ ...dinner, cashflow: 900 }, player(), theirs).words).toContain("Bea's payday: £900 came in.")
})

it('says what a cause gets, and never counts what somebody lacks', () => {
  expect(page(giving).words).toMatch(/Tax relief £170 The cause gets £850/)
  const { words, buttons } = page(giving, player({ cash: 1 }))
  expect(words).toContain('You do not have it to spare today, and nobody is counting. Not now')
  expect(words).not.toMatch(/short|Borrow/)
  expect(buttons).toHaveLength(1)
})

it('offers to put a part of a dream down between yes and no, and says what is missing', () => {
  const { words, buttons } = page({ ...dream, reserve: 700_000 }, { ...ready, cash: 1_000_000, stamps: stamps(3) })
  expect(buttons).toHaveLength(3)
  expect(words).toMatch(/Buy Starbonne, £6,000,000 short Put down £700,000 Not yet/)
  expect(words).toContain('Stamps 3 of 8')
  expect(page(dream, { ...ready, stamps: stamps(7) }).words).toContain('Buy Starbonne, 1 stamp short')
})

it('puts the last money to everybody through the same form', () => {
  expect(FORMS.backing).toBe(Backing)
})
