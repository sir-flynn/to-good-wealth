import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import type { Card, GameState, HobbyCard, Player } from '../../net/protocol'
import { balanceSheet, incomeLines, spendingLines } from '../logic/balanceSheet'
import { isCrowded, openDecisions } from '../logic/decisions'
import { flights, giveUpValue, hobbyLine } from '../logic/hobby'
import { card, player, state } from '../logic/testState'
import { ActionPanel } from '../turn/ActionPanel'
import { RollStage, WithDice } from '../turn/RollStage'
import { HobbyColumn } from './HobbyColumn'
import { Cards } from '../table/stages/dealt'

vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

beforeAll(Cards.fetch) // which a game does as it opens

const words = (node: ReactNode) => renderToStaticMarkup(node).replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ').replace(/ ([,.])/g, '$1').trim()
const idle = { act: () => {}, busy: false }
const asked: HobbyCard = { answers: ['Join, and borrow the kit', 'Join, and buy it all now', 'Not for me'], costs: [165, 1015, 0], id: 'flying', join: 165, monthly: 600, all: 3165, kit: 850, gives: 'Wings.' }
const flying = { id: 'flying', name: 'Flying lessons', monthly: 600, spent: 765, paydays: 1, gives: 'Wings.' }
const bea = player({ id: 'bea', name: 'Bea' })
const panel = (it: Card, me: Player, patch: Partial<GameState> = {}) => words(<ActionPanel state={state([me, bea], { card: it, ...patch })} me={me} moving={false} />)

describe('being asked along', () => {
  const it_ = card({ kind: 'hobby', title: 'Flying lessons', body: 'A trial flight.', hobby: asked })
  it('shows what five paydays come to beside what is left each month', () => {
    const page = panel(it_, player())
    for (const part of ['£3,165', 'You have left each month', '£1,000', 'After five paydays', 'Wings.', 'Join, and borrow the kit. £165', 'Join, and buy it all now. £1,015', 'Not for me. Free']) expect(page).toContain(part)
  })
  it('does not hint that kit makes no difference, nor lend for it', () => {
    const page = panel(it_, player({ cash: 200 }))
    expect(page).toContain('£815 short')
    expect(page).not.toMatch(/[Bb]orrow (£|the rest)|makes no difference/)
  })
  it('keeps somebody else\'s money out of it for an onlooker', () => {
    const page = panel(it_, player(), { turnId: 'bea', waiting: ['bea'] })
    expect(page).toContain('This is for Bea to settle.')
    expect(page).not.toMatch(/left each month|A trial flight|£/)
  })
  it('says what was answered', () => {
    const outcome = { chosen: 0, result: 'joined' as const, text: 'You start before the next payday.', paid: 165 }
    expect(panel({ ...it_, taken: true, hobby: { ...asked, outcome } }, player())).toMatch(/You chose: join, and borrow the kit, for £165\. You start before the next payday\. Continue/)
  })
})

describe('having one', () => {
  it('says how far it has got, and what it costs or leaves', () => {
    expect(hobbyLine(player({ hobby: flying }))).toBe('Flying lessons: £600 a payday. 1 of 5 so far.')
    expect(hobbyLine(player({ hobby: { ...flying, name: 'Beekeeping', monthly: 25, brings: 45, done: true, paydays: 7 } }))).toBe('Beekeeping: it leaves you £20 up each payday.')
    expect(hobbyLine(player({ ring: 'outer', hobby: flying }))).toBeNull()
  })
  it('is in the sums, so that they still add up', () => {
    const me = player({ hobby: { ...flying, name: 'Allotment', monthly: 10, saves: 30, brings: 45 }, finances: { passive: 0, income: 2045, expenses: 980, cashflow: 1065 } })
    const sum = (lines: { value: number }[]) => lines.reduce((all, { value }) => all + value, 0)
    expect(sum(spendingLines(me))).toBe(980)
    expect(sum(incomeLines(me))).toBe(2045)
    expect(balanceSheet(state([me]), me).assets).toEqual([])
  })
  it('asks once whether to keep up one that has given all it can', () => {
    const done = { ...flying, done: true, paydays: 5 }
    expect(openDecisions(state([]), player({ hobby: done }))).toEqual(['hobby'])
    expect(isCrowded(state([], { phase: 'roll' }), player({ hobby: done, hobbyNews: 'Eleven jars.' }))).toBe(true) // so that its story and the question both fit
    expect(openDecisions(state([]), player({ hobby: { ...done, paydays: 6 } }))).toEqual([])
    expect(openDecisions(state([]), player({ hobby: { ...done, monthly: 25, brings: 45 } }))).toEqual([])
    expect(openDecisions(state([]), player({ ring: 'outer', hobby: done }))).toEqual([])
  })
  it('can be given up on your own turn before a roll, and says what that brings in', () => {
    const me = player({ hobby: { ...flying, kit: 850 } })
    expect(words(<HobbyColumn state={state([me], { phase: 'roll' })} me={me} {...idle} />)).toMatch(/You would get £283 for the kit\. Give it up$/)
    expect(words(<HobbyColumn state={state([me], { phase: 'roll', turnId: 'bea' })} me={me} {...idle} />)).toContain('before you roll')
    expect(giveUpValue({ ...flying, name: 'Old motorbike', kit: 700, sells: 1300 })).toBe('You would get £1,300 for the old motorbike and £233 for the kit.')
  })
  it('tells its story at the start of the next turn', () => {
    const me = player({ hobby: flying, hobbyNews: 'You held it level.' })
    expect(words(<RollStage state={state([me], { phase: 'roll' })} me={me} {...idle} />)).toContain('You held it level.')
  })
})

describe('wings', () => {
  const learnt = [{ kind: 'wings' as const, text: 'Wings.' }]
  const outer = [{ kind: 'visit' as const, label: 'Como', price: 9000 }, { kind: 'payday' as const, label: 'Payday' }, { kind: 'visit' as const, label: 'Rome', price: 4000 }]
  it('are offered beside the dice, once out of The Grind', () => {
    const page = (me: Player) => words(<WithDice value><RollStage state={state([me], { phase: 'roll', outer })} me={me} {...idle} /></WithDice>)
    expect(page(player({ ring: 'outer', learnt }))).toContain('Fly somewhere')
    expect(page(player({ learnt }))).not.toContain('Fly somewhere')
  })
  it('go only to visits, with new stamps first', () => {
    const found = flights(state([], { outer }), player({ cash: 5000, stamps: [{ name: 'Como' }] }))
    expect(found.map(({ pos }) => pos)).toEqual([2, 0])
    expect(found[1]!.detail).toBe('£9,000 to go in, which you do not have. You have this stamp.')
  })
})
