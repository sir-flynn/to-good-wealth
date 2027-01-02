import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { GameState, Opened, Result } from '../../net/protocol'
import { finalePages } from '../logic/finale'
import { mount } from '../logic/testMount'
import { player, score, state } from '../logic/testState'
import { stepsOf, totalsAt } from './counting'
import { Finale } from './Finale'
import { FinalStandings } from './FinalStandings'
import { HowYouChose } from './HowYouChose'
import { useSteps } from './useSteps'
import { WinScreen } from './WinScreen'

vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})
afterEach(() => { vi.useRealTimers() })

const words = (node: React.ReactNode) => renderToStaticMarkup(node).replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ')
const me = player({ ring: 'outer' })
const bea = player({ id: 'bea', name: 'Bea' }) // who never left The Grind
const opened: Opened[] = [{ id: 1, runnerId: 'bea', strengths: [{ playerId: 'bea', pays: 10 }], order: ['me', 'bea'] }, { id: 2, strengths: [], order: ['me', 'bea'] }]
const result = (patch: Partial<Result> = {}): Result => ({
  winnerIds: ['me'], decided: 'dream', epilogues: [], quarters: opened, loose: [{ kind: 'news', playerId: 'me', text: 'It came out.', change: -10, points: -5 }],
  scores: [score('me', 'Marlowe', { freedom: 10, dream: 20, reputation: -5, total: 25 }), score('bea', 'Bea', { reputation: -5, quarters: 10, total: 5 })],
  places: [{ playerId: 'me', place: 1, by: 'dream' }, { playerId: 'bea', place: 2, by: 'quarters' }], ...patch,
})
const over = (patch: Partial<Result> = {}, more: Partial<GameState> = {}) => state([me, bea], { phase: 'over', winnerId: 'me', winner: { name: 'Marlowe', dreamId: 'starbonne', stamps: [], points: 25 }, result: result(patch), ...more })

describe('the place cards', () => {
  const now = over()
  const pages = finalePages(now)
  const on = (kind: string, step = 0) => { const all = totalsAt(pages.find((page) => page.kind === kind)!, step, now); return all && [all.get('me'), all.get('bea')] }
  it('count up with the paper, and say nothing before', () => {
    expect(on('day')).toBeNull()
    expect([0, 1, 2].map((step) => on('count', step))).toEqual([[10, 0], [30, 0], [30, -5]]) // a name that only costs is counted too
    expect([0, 1, 2].map((step) => on('quarters', step))).toEqual([[30, -5], [30, 5], [30, 5]])
    expect(on('secret')).toEqual([25, 5])
    expect(on('place')).toEqual([25, 5])
  })
  it('have points for whoever never left The Grind', () => {
    const page = renderToStaticMarkup(<WinScreen state={over({ places: [] })} myId="me" />)
    expect(page).toContain('\u2068Bea\u2069, 5 points')
    expect(page).not.toContain('in The Grind')
  })
  it('leave an outline once they stand on the podium, which still opens whose it is', () => {
    const page = renderToStaticMarkup(<WinScreen state={over()} myId="me" />)
    expect(page).toMatch(/_outline_[^>]*aria-label="\u2068Bea\u2069, 5 points, on the podium\. Look at their dream and money"/)
    expect(page).not.toMatch(/_seat_/) // no second card of theirs
    expect(words(<WinScreen state={over()} myId="me" />)).toMatch(/You 25 points.*Bea 5 points/)
  })
})

describe('what adds up by itself', () => {
  it('takes as long as its page, with as long again at the end', () => {
    const now = over()
    for (const page of finalePages(now)) { const { most, each } = stepsOf(page, now.result); expect(each * (most + 1)).toBeLessThan(page.ms) }
  })
  it('goes on with time, begins again on another page, and is all there with less motion', async () => {
    const page = mount(({ at, still }: { at: number; still: boolean }) => useSteps(at, { most: 2, each: 20 }, still))
    expect(page.render({ at: 1, still: false })).toBe(0)
    await vi.waitFor(() => expect(page.now()).toBe(2))
    expect(page.render({ at: 2, still: false })).toBe(0)
    expect(page.render({ at: 3, still: true })).toBe(2)
    page.unmount()
  })
})

it('begins the end on a page that can be skipped, without a button to go back further', () => {
  const page = renderToStaticMarkup(<Finale state={over({ watching: ['me'] })} myId="me" onDone={() => {}} />)
  expect(page).toMatch(/aria-disabled="true"[^>]*>Back/)
  expect(page.match(/button-primary/g)).toHaveLength(1)
})

it('has one solid button, whoever may do what', () => {
  const solid = (patch: Partial<Result>, more: Partial<GameState> = {}) => [...renderToStaticMarkup(<WinScreen state={over(patch, more)} myId="me" />).matchAll(/button-primary[^>]*>([^<]*)/g)].map(([, name]) => name)
  expect(solid({})).toEqual(['Play again together'])
  expect(solid({}, { hostId: 'bea' })).toEqual(['Carry on living'])
  expect(solid({ carryOn: { byId: 'bea', yes: ['bea'], waiting: ['me'] } })).toEqual(['Carry on too'])
  expect(solid({ carryOn: { byId: 'me', yes: ['me'], waiting: ['bea'] } })).toEqual([])
  expect(solid({ watching: ['bea'] })).toEqual([])
})

it('opens only this player’s row, and only where asked', () => {
  const rows = (mineOpen: boolean) => renderToStaticMarkup(<FinalStandings state={over()} myId="me" mineOpen={mineOpen} />).match(/<details[^>]*open/g)?.length ?? 0
  expect([rows(true), rows(false)]).toEqual([1, 0])
})

it('has the two questions also where nothing was scored', () => {
  expect(words(<HowYouChose state={over()} myId="me"><p>Asked</p></HowYouChose>)).toContain('Two questions Only you see this')
})
