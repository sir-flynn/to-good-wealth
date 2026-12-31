import { expect, test } from 'vitest'
import deals from '../../../../backend/internal/game/content/market.json'
import type { DearLoan, Roll } from '../../net/protocol'
import { stampSpaces } from '../../scene/board/openStamps'
import { announcement } from './announcement'
import { manyOf } from './assetClass'
import { hardshipOf } from './hardship'
import { repayHint, rollHint } from './hints'
import { card, player, stamps, state } from './testState'

const roll = (patch: Partial<Roll> = {}): Roll => ({ seq: 1, playerId: 'me', dice: [4], ring: 'inner', from: 0, to: 4, ...patch })

test('points out the loan that is worth repaying, once cash covers it', () => {
  const loans = [
    { id: 'bank', name: 'Bank loan', balance: 4000, payment: 400 },
    { id: 'car', name: 'Car finance', balance: 5000, payment: 130 },
  ]
  expect(repayHint(player({ loans, cash: 900 }))).toBeNull()
  expect(repayHint(player({ loans, cash: 4500 }))).toBe('Repaying £4,000 to the bank would cut expenses by £400 a month. See Money and loans.')
  expect(repayHint(player({ loans: loans.slice(1), cash: 5000 }))).toMatch(/your car finance .* £130 a month/)
  expect(repayHint(player({ loans, cash: 4500, ring: 'outer' }))).toBeNull()
  const near = player({ loans, cash: 4500, finances: { passive: 700, income: 2000, expenses: 1000, cashflow: 1000 } })
  expect(repayHint(near)).toContain('by £400 a month and get you out of The Grind at the start of your next turn.')
})

test('says when a player has done enough to leave, and never asks for another £1', () => {
  const at = (passive: number) => {
    const me = player({ finances: { passive, income: 3000, expenses: 1000, cashflow: 2000 } })
    return rollHint(me, state([me]))
  }
  expect(at(1000)).toContain('Another £1 a month')
  expect(at(1001)).toMatch(/^You have done it\. Roll once more/)
})

test('says where stamps come from while they are still needed', () => {
  const me = player({ ring: 'outer', cash: 10, stamps: stamps(2) })
  expect(rollHint(me, state([me]))).toMatch(/6 more stamps\. You have 2 of the 8\. Hotels and visits give a stamp/)
  const travelled = player({ ring: 'outer', cash: 10, stamps: stamps(8) })
  expect(rollHint(travelled, state([travelled]))).not.toMatch(/give a stamp/)
})

test('lights only visits that would earn a new stamp, on your own turn', () => {
  const place = (name: string) => ({ id: name, name, category: 'bar' as const, lat: 0, lng: 0 })
  const outer = [
    { kind: 'payday' as const, label: '' }, { kind: 'visit' as const, label: '', place: place('Place 0') },
    { kind: 'visit' as const, label: '', place: place('New') }, { kind: 'venture' as const, label: '', place: place('Hotel') },
  ]
  const me = player({ ring: 'outer', stamps: stamps(1) })
  const now = state([me], { phase: 'roll', outer })
  expect(stampSpaces(now, me)).toEqual([2])
  expect(stampSpaces({ ...now, turnId: 'bea' }, me)).toEqual([])
  expect(stampSpaces({ ...now, phase: 'card' }, me)).toEqual([])
  expect(stampSpaces(now, { ...me, stamps: stamps(8) })).toEqual([])
})

test('explains a loan or a fresh start that nobody chose', () => {
  const me = player()
  const now = (patch: Partial<Roll>) => state([me], { lastRoll: roll(patch) })
  expect(hardshipOf(now({}), 'me')).toBeNull()
  expect(hardshipOf(now({ borrowed: 3000 }), 'me')?.title).toBe('You had to borrow £3,000, which adds £300 a month.')
  expect(hardshipOf(now({ borrowed: 3000 }), 'bea')?.title).toMatch(/^They had to borrow/)
  expect(hardshipOf({ ...now({ borrowed: 3000 }), turnId: 'bea' }, 'me')).toBeNull()
  const fresh = hardshipOf(now({ freshStart: { sold: ['A flat', 'A garage'], cleared: 9000, cash: 3500 } }), 'me')
  expect(fresh?.lines).toEqual([
    'A flat and A garage had to be sold, and the £9,000 borrowed from the bank is written off.',
    'You have £3,500 to begin again with, and miss the next two turns.',
  ])
  const taxed = (tax: { pot?: number; tax?: number }, who = 'me') => hardshipOf(now({ freshStart: { sold: [], cleared: 0, cash: 3500, ...tax } }), who)!.lines[0]
  expect(taxed({ pot: 2000, tax: 1100 })).toBe('The £2,000 you had set aside for tax has gone too, but the £1,100 you owed the Ministry of Brown Envelopes is written off.')
  expect(taxed({ pot: 2000 })).toBe('The £2,000 you had set aside for tax has gone too.')
  expect(taxed({ tax: 1100 }, 'bea')).toBe('The £1,100 they owed the Ministry of Brown Envelopes is written off.')
  const past: DearLoan[] = [{ id: 'd', turn: 1, lent: 4000, cost: 1600, paydays: 2, bought: ['A flat'], brought: -9000, lost: 9000, sold: true, ended: 'freshStart' }]
  const scored = player({ credit: { score: 500, saved: 0, proven: false, cooling: 0, marks: [] }, dear: { limit: 6000, room: 6000, price: 200, past } })
  const told = hardshipOf({ ...now({ freshStart: { sold: ['A flat'], cleared: 9000, dear: 4000, cash: 3500 } }), players: [scored] }, 'me')!.lines
  expect(told[0]).toMatch(/^£4,000 from One Question Loans cost you £1,600/) // the lesson, before anything can cut it off
  expect(told[1]).toBe('The £9,000 borrowed from the bank and One Question Loans is written off.') // which leaves out the flat it has just named
  expect(told[2]).toMatch(/Your credit score drops by 150, so the bank charges you more\.$/)
  expect(hardshipOf(now({ freshStart: { sold: [], cleared: 0, cash: 3500 } }), 'me')?.lines).toHaveLength(1)
  const again = { freshStart: { sold: [], cleared: 0, cash: 2100, job: 'Florist' } }
  const second = hardshipOf({ ...now(again), players: [player({ comebacks: [{ kind: 'broke', points: 10 }] })] }, 'me')!
  expect(second.title).toBe('It has happened again, and it is not the end. You start afresh.')
  expect(second.lines[0]).toBe('Somebody at the job centre was kind, and you are a florist now, with £2,100 to begin with. You go back to the first space, and miss no turns.')
  expect(second.lines.join(' ')).toContain('your stamps and your pension come too')
  expect(second.lines.join(' ')).toContain('coming back brings you 10 points on top')
  expect(hardshipOf(now(again), 'me')!.lines.join(' ')).not.toContain('points')
  const playingOn = { ...now(again), players: [player({ comebacks: [{ kind: 'broke' as const, points: 10 }] })], encore: { rounds: 3 } }
  expect(hardshipOf(playingOn, 'me')!.lines.join(' ')).not.toContain('points') // nothing is counted any more
  expect(hardshipOf(now(again), 'bea')!.title).toContain('happened to them again')
})

test('announces the roll, then what came of saying yes', () => {
  const me = player({ cash: 1400 })
  const landed = state([me], { card: card({ kind: 'property', title: 'A small flat' }), lastRoll: roll() })
  expect(announcement(landed, 'me')).toBe('You rolled 4 and landed on A small flat. Waiting for you.')
  expect(announcement({ ...landed, card: { ...landed.card!, taken: true } }, 'me')).toMatch(/^Bought\..* You have £1,400 left\.$/)
})

test('says aloud whether a price is within reach, to the player it is put to', () => {
  const bea = player({ id: 'bea' })
  const at = (cash: number, myId = 'me') =>
    announcement(state([player({ cash }), bea], { card: card({ kind: 'property', title: 'A small flat', cost: 3000 }) }), myId)
  expect(at(1400)).toContain('It costs £3,000 and you are £1,600 short.')
  expect(at(3400)).toContain('It costs £3,000 and you have £3,400.')
  expect(at(1400, 'bea')).not.toContain('It costs')
})

test('has a plural for everything a buyer may want', () => {
  const wanted = new Set(deals.map((deal) => manyOf(deal.class)))
  expect(wanted).toContain('blocks of flats')
  expect([...wanted].filter((name) => !/s( of flats)?$/.test(name))).toEqual([])
})
