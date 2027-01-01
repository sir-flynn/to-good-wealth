import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import type { Card, GameState, LateReturn, Ministry, Player, TaxReturn } from '../../net/protocol'
import { SPACES, TOPICS } from '../help/content'
import { arrivalLines } from '../logic/arrival'
import { isPlayedFor, missedNews } from '../logic/away'
import { balanceSheet } from '../logic/balanceSheet'
import { repayHint } from '../logic/hints'
import { card, player, state } from '../logic/testState'
import { Statement } from '../money/Statement'
import { fetchPapers } from '../table/papers/usePapers'
import { ActionPanel } from '../turn/ActionPanel'

vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

beforeAll(fetchPapers)

const words = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ').replace(/ ([,.])/g, '$1').trim()
const markup = (node: ReactNode) => renderToStaticMarkup(node)
const ministry = (patch: Partial<Ministry> = {}): Ministry => ({ untaxed: 3000, free: 1000, rate: 20, toCome: 400, pot: 0, saving: false, dueIn: 3, ...patch })
const late: LateReturn = { tax: 1000, fines: 100, interest: 0, monthly: 189, next: 970, left: 3 }
const figures: TaxReturn = { untaxed: 6000, free: 1000, rate: 20, tax: 1000, pot: 200, monthly: 137, fine: 100 }
const bea = player({ id: 'bea', name: 'Bea' })
const panel = (it: Card, me = player(), patch: Partial<GameState> = {}) => markup(<ActionPanel state={state([me, bea], { card: it, ...patch })} me={me} moving={false} />)
const roll = (me: Player) => markup(<ActionPanel state={state([me, bea], { phase: 'roll' })} me={me} moving={false} />)
const money = (me: Player, patch: Partial<GameState> = {}) => markup(<Statement state={state([me, bea], { phase: 'roll', ...patch })} me={me} onClose={() => {}} />)
const asked = (patch: Partial<Card> = {}) => card({
  kind: 'tax', from: 'ministry', title: 'Your return is due', body: 'It has enclosed a form.', return: figures,
  tax: { answers: ['Send it and pay', 'Send it, and ask for time', 'Deal with it later'], costs: [800, 0, 0] }, ...patch,
})

describe('a tax return', () => {
  it('shows how it adds up, and what each answer means', () => {
    const page = words(panel(asked()))
    for (const part of ['Paid to you untaxed ? £6,000', 'Free of tax £1,000', 'Tax, 20% of the rest £1,000', 'Set aside £200', 'Send it and pay. £800, leaves you £2,200', 'Deal with it later. £100 more at once, and more again at every payday']) expect(page).toContain(part)
    expect(page).not.toContain('Free Deal')
  })
  it('gives time only to somebody who cannot pay', () => {
    expect(words(panel(asked()))).toContain('ask for time. Only if you cannot pay it all today')
    const poor = words(panel(asked(), player({ cash: 500 })))
    expect(poor).toContain('Send it and pay. £800, £300 short')
    expect(poor).toContain('ask for time. £137 a payday, for 6 paydays')
  })
  it('says what putting it off costs, and nothing of it to an onlooker', () => {
    const page = words(panel(asked(), player(), { turnId: 'bea', waiting: ['bea'] }))
    expect(page).toContain('A letter from the Ministry of Brown Envelopes came for Bea.')
    expect(page).not.toMatch(/Deal with it|£/)
    const own = words(panel(asked()))
    expect(own).toMatch(/Deal with it later\W+£100 more at once/)
    expect(own).not.toMatch(/later Free/)
  })
  it('says what came of it, with one way on', () => {
    const tax = { ...asked().tax!, outcome: { chosen: 0, result: 'sent' as const, text: 'It is content.', paid: 800 } }
    const page = words(panel(asked({ taken: true, tax })))
    expect(page).toContain('You chose: send it and pay, for £800. It is content.')
    expect(page).toMatch(/Carry on$/)
  })
  it('can be sent late, before a roll', () => {
    expect(words(roll(player({ ministry: ministry({ late }) })))).toContain('Your tax return is late £1,100 today, and £970 more at your next payday.')
  })
})

describe('a letter', () => {
  it('that brings money back says so', () => {
    expect(words(panel(card({ kind: 'tax', from: 'ministry', title: 'A refund', gain: 210 })))).toContain('Paid back to you £210')
  })
  it('that wants nothing is read before the roll', () => {
    expect(words(roll(player({ ministry: ministry({ news: { title: 'A brown envelope', body: 'Tell us by 5 October.' } }) })))).toContain('A brown envelope Tell us by 5 October.')
  })
})

describe('tax to come', () => {
  it('stands beside the money, with a switch', () => {
    const page = money(player({ ministry: ministry({ pot: 150 }) }))
    expect(words(page)).toContain('Tax to come ? £400 Set it aside each payday £150 so far, due in 3 paydays')
    expect(page).toMatch(/role="switch"/)
    expect(page).not.toMatch(/<input[^>]*disabled/)
  })
  it('can only be switched on the player\'s own turn', () => {
    const page = money(player({ ministry: ministry() }), { turnId: 'bea' })
    expect(page).toMatch(/<input[^>]*disabled/)
    expect(words(page)).toContain("It is Bea's turn.")
  })
  it('says nothing to somebody the Ministry has never written to', () => {
    expect(words(money(player()))).not.toContain('Tax to come')
  })
  it('still counts what was set aside as theirs', () => {
    const me = player({ ministry: ministry({ pot: 150 }) })
    expect(balanceSheet(state([me]), me).owned).toBe(3150)
  })
})

it('tells of a ticking engine on a turn, and of how it ended before the next roll', () => {
  expect(words(roll(player({ car: { ticking: true } })))).toContain('The engine is ticking.')
  const me = player({ car: { lesson: 'You got away with it.' } })
  expect(words(roll(me))).toContain('You got away with it.')
  expect(words(panel(card({ title: 'A setback' }), me))).not.toContain('You got away with it.')
})

it('settles up on the way into The Good Life', () => {
  const lines = arrivalLines(player({ ring: 'outer' }), { paid: 200_000, cleared: 0, loans: [], tax: 740, car: 'The engine was still ticking.' }).join(' ')
  expect(lines).toContain('You also settled £740 with the Ministry of Brown Envelopes')
  expect(lines).toContain('The engine was still ticking.')
})

it('tells somebody who was away that their return was sent', () => {
  const missed = { turns: 0, offers: [], before: 3000, after: 2000, tax: 1000 }
  expect(missedNews(missed)).toContain('The Ministry was answered for you, for £1,000.')
  expect(isPlayedFor(player({ playedFor: true }), 3)).toBe(true) // which the server says for this alone too
})

it('calls a plan for the tax by a name that fits the sentence', () => {
  expect(repayHint(player({ loans: [{ id: 'tax', name: 'Ministry of Brown Envelopes', balance: 600, payment: 103 }] }))).toContain('Repaying your tax would')
})

it('names the real office in one place only, and says that this is not advice', () => {
  const named = [...TOPICS, ...SPACES].filter(({ text }) => /HM Revenue|GOV\.UK/.test(text))
  expect(named).toHaveLength(1)
  expect(named[0].text).toContain('is not advice')
})
