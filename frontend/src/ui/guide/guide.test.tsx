import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { Card, GameState, Player } from '../../net/protocol'
import { OnTable } from '../table/stages/testCard'
import { HowToPlay } from '../help/HowToPlay'
import { useGame } from '../../net/store'
import { mount } from '../logic/testMount'
import { card, player, state } from '../logic/testState'
import { OpeningStage } from '../opening/OpeningStage'
import { Guide } from './Guide'
import { Guided } from './Guided'
import { noteTold, setTips, useTips, type TipId } from './tips'
import { useTip } from './useTip'

// The layouts ask the browser about its window as soon as they load.
vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

let kept: Map<string, string>
beforeEach(() => {
  kept = new Map()
  vi.stubGlobal('localStorage', { getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, value: string) => kept.set(key, value) })
  setTips(true)
})
afterEach(() => vi.unstubAllGlobals())

const saved = () => JSON.parse(kept.get('tgw-tips') ?? 'null')
const words = (node: ReactNode, guided = true) => renderToStaticMarkup(<Guided value={guided}>{node}</Guided>).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')

/** Tips are only given inside a game, so the hook is run as though it stood in one. */
function follow(id: TipId, lasts?: 'turn' | 'game') {
  Object.assign(Guided, { _currentValue: true })
  const page = mount(({ wanted, code, turnNo }: { wanted: boolean; code: string; turnNo: number }) => useTip(id, wanted, { code, turnNo } as GameState, lasts))
  return { at: (turnNo: number, wanted = true, code = 'ABCD') => page.render({ wanted, code, turnNo }), end: () => { page.unmount(); Object.assign(Guided, { _currentValue: false }) } }
}

it('gives a tip on one turn, and never again on this device', () => {
  const tip = follow('deal')
  expect([tip.at(2, false), tip.at(3), tip.at(3), tip.at(4), tip.at(3, true, 'WXYZ'), tip.at(1)]).toEqual([false, true, true, false, false, false])
  expect(saved().told.deal).toEqual({ code: 'ABCD', turnNo: 3 })
  tip.end()
})

it('keeps one for a whole game until it has been done', () => {
  const tip = follow('board', 'game')
  expect([tip.at(2), tip.at(6)]).toEqual([true, true])
  noteTold('board', true)
  expect([tip.at(6), tip.at(7, true, 'WXYZ')]).toEqual([false, false])
  tip.end()
})

it('stops at once when they are turned off, and begins again when they are turned on', () => {
  const tip = follow('deal')
  expect(tip.at(3)).toBe(true)
  setTips(false)
  expect(tip.at(3)).toBe(false)
  expect(saved().off).toBe(true)
  setTips(true)
  expect(tip.at(9)).toBe(true)
  tip.end()
})

it('does not undo what another tab has kept', () => {
  kept.set('tgw-tips', JSON.stringify({ off: true, told: { steps: true } }))
  noteTold('deal', true)
  expect(saved()).toEqual({ off: true, told: { steps: true, deal: true } })
})

it('goes on where nothing can be kept, or what was kept makes no sense', () => {
  kept.set('tgw-tips', '{nonsense')
  expect(() => noteTold('deal', true)).not.toThrow()
  vi.stubGlobal('localStorage', { getItem() { throw new Error('blocked') }, setItem() { throw new Error('blocked') } })
  expect(() => setTips(false)).not.toThrow()
  expect(useTips.getState().off).toBe(true)
})

const deal = card({ kind: 'property', class: 'flat', title: 'A flat', price: 60_000, cost: 5000, mortgage: 55_000, cashflow: 300, offers: [57_000] })
const show = (shown: Card, me: Player, patch: Partial<GameState> = {}, guided = true) =>
  words(<OnTable card={shown} state={state([me], { card: shown, ...patch })} me={me} act={() => {}} busy={false} />, guided)

it('says on a first deal which button does what', () => {
  const page = show(deal, player({ cash: 9000 }))
  for (const said of ['“Buy it” takes the deal. “Leave it” is fine', '“Make an offer” asks for a lower price', 'No more tips']) expect(page).toContain(said)
  expect(page).not.toContain('lends you the rest')
  expect(show({ ...deal, offers: undefined }, player({ cash: 9000 }))).not.toContain('Make an offer')
})

it('says how to borrow the rest, and what that costs, only where somebody would lend it', () => {
  const lent = '“Borrow £2,000” lends you the rest. It costs £200 every month'
  const short = player({ cash: 3000 })
  expect(show(deal, short)).toContain(lent)
  expect(show(card({ kind: 'splurge', title: 'Dinner', cost: 5000 }), short)).toContain(lent)
  const cannot = 'lends you the rest'
  expect(show(deal, short, { closing: { left: 2 } })).not.toContain(cannot)
  expect(show(card({ kind: 'venture', cost: 5000 }), { ...short, ring: 'outer' })).not.toContain(cannot)
  expect(show(deal, player({ cash: 0, finances: { passive: 0, income: 0, expenses: 0, cashflow: 0 }, dear: undefined }))).not.toContain(cannot)
})

it('keeps quiet on somebody else\'s card, once it is bought, and in the reel', () => {
  const me = player({ cash: 3000 })
  const quiet = [show(deal, me, { turnId: 'bea', waiting: ['bea'] }), show({ ...deal, taken: true }, me), show(deal, me, {}, false)]
  for (const page of quiet) expect(page).not.toContain('No more tips')
})

it('gives and counts none while nobody is there to read it', () => {
  const at = (me: Player) => renderToStaticMarkup(<Guide me={me}><OnTable card={deal} state={state([me], { card: deal })} me={me} act={() => {}} busy={false} /></Guide>)
  const here = player({ cash: 3000 })
  for (const gone of [{ still: true }, { connected: false }, { connected: false, asleep: true }]) expect(at({ ...here, ...gone })).not.toContain('No more tips')
  Object.assign(useGame.getInitialState(), { status: 'reconnecting' }) // which is what rendering to a string reads
  expect(at(here)).not.toContain('No more tips')
  Object.assign(useGame.getInitialState(), { status: 'open' })
  expect(at(here)).toContain('No more tips')
  Object.assign(useGame.getInitialState(), { status: 'idle' })
})

it('counts a tip only from when its reader is back', () => {
  const tip = follow('deal')
  const there = (here: boolean) => Object.assign(Guided, { _currentValue: here })
  there(false)
  expect(tip.at(2)).toBe(false)
  expect(saved().told).toEqual({})
  there(true)
  expect(tip.at(5)).toBe(true)
  tip.end()
})

it('begins with three steps and where the help is', () => {
  const page = (guided: boolean) => words(<OpeningStage state={state([player()], { phase: 'roll' })} me={player()} onCarryOn={() => {}} />, guided)
  for (const said of ['Roll, and see', 'Buy things that pay you every month', 'you leave The Grind', 'question mark at the top']) expect(page(true)).toContain(said)
  expect(page(false)).not.toContain('question mark')
})

it('has the same in the help: how to look around, where a dream is bought, and the two rates', () => {
  const page = words(<HowToPlay onClose={() => {}} />)
  for (const said of ['Drag to turn the board. Scroll, or pinch', 'turns to show each one as it comes up', 'at its own space', 'a tenth of the price reserves it', 'a mortgage costs 6% a year and a bank loan, with a Fair score, 10% a month']) expect(page).toContain(said)
})
