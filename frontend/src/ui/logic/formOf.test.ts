import { describe, expect, it } from 'vitest'
import type { CardKind } from '../../net/protocol'
import { type CardForm, formOf } from './formOf'
import { card, player, state } from './testState'

const table = state([player()])
const form = (patch: Parameters<typeof card>[0]) => formOf(card(patch), table)

const PLAIN: Record<CardKind, CardForm> = {
  property: 'property', business: 'property', shares: 'shares', market: 'sale', splurge: 'outing', bill: 'bill', giving: 'giving', baby: 'bill', redundancy: 'bill',
  company: 'bill', payday: 'payday', venture: 'property', visit: 'outing', dream: 'dream', approach: 'stranger', residency: 'stay', meeting: 'meeting', publicity: 'story',
  letter: 'letter', problem: 'story', craze: 'craze', tax: 'story', hobby: 'story', favour: 'story', row: 'story', repair: 'story', casino: 'casino', car: 'story', last: 'last',
  backing: 'backing', caller: 'caller', sealed: 'letter',
}
const approach = { pays: 0, fee: 0, clues: [] }

describe('the form of a card', () => {
  it.each(Object.entries(PLAIN) as [CardKind, CardForm][])('%s is %s', (kind, expected) => {
    expect(form({ kind })).toBe(expected)
  })

  it('makes a letter of whatever has the seal, true or false, and a story of an adviser or a friend', () => {
    expect(form({ kind: 'tax', from: 'ministry' })).toBe('letter')
    expect(form({ kind: 'tax', from: 'ministry', approach })).toBe('letter')
    expect(form({ kind: 'approach', from: 'ministry', approach })).toBe('letter')
    expect(form({ kind: 'tax', tax: { answers: [], costs: [] } })).toBe('story')
  })

  it('keeps a deal that somebody has to vouch for a deal, and anything else from a stranger an offer', () => {
    expect(form({ kind: 'business', approach })).toBe('property')
    expect(form({ kind: 'property', approach, sayso: true })).toBe('property')
    expect(form({ kind: 'approach', approach })).toBe('stranger')
  })

  it('knows a contract abroad, the press and fame by what they carry', () => {
    expect(form({ kind: 'row', row: { rowId: 'r', step: 'notice', answers: [] } })).toBe('story')
    expect(form({ kind: 'problem', publicity: { answers: [] } })).toBe('story')
    expect(form({ kind: 'letter', publicity: { answers: [], costs: [] } })).toBe('letter')
    expect(form({ kind: 'craze', craze: { step: 1, how: '', ladder: [], answers: [] } })).toBe('craze')
  })

  it('asks about a business only where there is something to ask', () => {
    for (const effect of ['grow', 'float'] as const) expect(form({ kind: 'company', effect })).toBe('property')
    for (const effect of ['windfall', 'cost', 'shrink', 'close'] as const) expect(form({ kind: 'company', effect })).toBe('bill')
    expect(form({ kind: 'venture', ownerId: 'bea' })).toBe('bill')
  })

  it('reports a fresh start in place of the bill that brought it, and only for whoever has the turn', () => {
    const roll = { seq: 1, playerId: 'me', dice: [1], ring: 'inner' as const, from: 0, to: 1, freshStart: { sold: [], cleared: 0, cash: 0 } }
    const bill = card({ kind: 'bill' })
    expect(formOf(bill, { lastRoll: roll, turnId: 'me' })).toBe('report')
    expect(formOf(bill, { lastRoll: roll, turnId: 'bea' })).toBe('bill')
    expect(formOf(card({ kind: 'business' }), { lastRoll: roll, turnId: 'me' })).toBe('property')
  })

  it('does not change while the card is on the table', () => {
    for (const kind of Object.keys(PLAIN) as CardKind[]) expect(form({ kind, taken: true })).toBe(form({ kind }))
    expect(form({ kind: 'approach', approach: { ...approach, reveal: { kind: 'scam', title: '', body: '', back: 0, signs: [] } } })).toBe('stranger')
  })
})
