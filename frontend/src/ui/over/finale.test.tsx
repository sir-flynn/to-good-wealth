import { renderToStaticMarkup } from 'react-dom/server'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import type { Epilogue, GameState, Result, Score } from '../../net/protocol'
import { bySeat, finalePages, partsOf } from '../logic/finale'
import { mount } from '../logic/testMount'
import { player, state } from '../logic/testState'
import { CarryOn } from './CarryOn'
import { Finale } from './Finale'
import { FinaleContent } from './FinaleContent'
import { usePages } from './usePages'
import { WinScreen } from './WinScreen'

vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

const words = (node: ReactNode) => renderToStaticMarkup(node).replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ')
const me = player({ ring: 'outer' })
const bea = player({ id: 'bea', name: 'Bea', ring: 'outer' })
const score = (playerId: string, name: string, patch: Partial<Score> = {}): Score => ({ playerId, name, freedom: 20, dream: 0, stamps: 9, reputation: 40, total: 69, ...patch })
const years = (playerId: string, name: string, patch: Partial<Epilogue> = {}): Epilogue => ({ playerId, name, lines: ['One.', 'Two.', 'Three.'], ...patch })
const scores = [score('bea', 'Bea', { dream: 60, total: 129 }), score('me', 'Marlowe')]
const result = (patch: Partial<Result> = {}): Result => ({ winnerIds: ['bea'], scores, decided: 'dream', loose: [], epilogues: [years('me', 'Marlowe'), years('bea', 'Bea')], ...patch })
const over = (patch: Partial<Result> = {}, more: Partial<GameState> = {}) =>
  state([me, bea], { phase: 'over', winnerId: 'bea', winner: { name: 'Bea', dreamId: 'starbonne', stamps: [], points: 129 }, scores, closing: { left: 0 }, result: result(patch), ...more })

describe('the pages of the end', () => {
  const time = (r: Result) => finalePages({ result: r }).reduce((sum, { ms }) => sum + ms, 0)
  const six = Array.from({ length: 6 }, (_, i) => years(`p${i}`, `P${i}`))
  const loose = (n: number) => Array.from({ length: n }, () => ({ kind: 'news' as const, playerId: 'me', text: 'It came out.', change: -4 }))

  it('come in order: the day, what was left open, everybody, the count and the winner', () => {
    expect(finalePages({ result: result({ loose: loose(1) }) }).map(({ kind }) => kind)).toEqual(['day', 'loose', 'years', 'years', 'count', 'winner'])
    expect(finalePages({})).toEqual([])
  })
  it('take about 45 seconds for two and never more than 90', () => {
    expect(time(result())).toBeLessThanOrEqual(46_000)
    expect(time(result({ loose: loose(2) }))).toBeLessThanOrEqual(47_000)
    expect(time(result({ epilogues: six }))).toBeLessThanOrEqual(90_000)
    expect(time(result({ epilogues: [...six, years('x', 'X', { left: true, lines: ['Gone.'] })], loose: loose(12) }))).toBeLessThanOrEqual(90_000)
  })
  it('show the count in the order of the seats, with only the parts that anybody has', () => {
    expect(bySeat(scores, [me, bea]).map(({ playerId }) => playerId)).toEqual(['me', 'bea'])
    expect(partsOf(scores).map(({ name }) => name)).toEqual(['Freedom', 'Stamps', 'Dreams', 'Reputation'])
  })
  it('say what each is about', () => {
    const now = over({ loose: loose(1) })
    const pages = finalePages(now).map((page) => words(<FinaleContent page={page} state={now} myId="me" still />))
    for (const [i, part] of ['The last day', 'It came out. Reputation -4.', 'Marlowe One. Two. Three.', 'Ten years on', 'Bea 129', 'Bea wins A dream come true made the biggest difference.'].entries()) expect(pages[i]).toContain(part)
    expect(pages[4].indexOf('Marlowe')).toBeLessThan(pages[4].indexOf('Bea'))
  })
})

describe('turning them', () => {
  const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
  const start = () => {
    const done = vi.fn()
    const times = [150, 150]
    const page = mount(() => usePages(times, done))
    page.render({})
    return { page, done }
  }
  it('happens by itself, and the results follow', async () => {
    const { page, done } = start()
    await vi.waitFor(() => expect(page.now().at).toBe(1))
    await vi.waitFor(() => expect(done).toHaveBeenCalledOnce())
    page.unmount()
  })
  it('does not start a page again when somebody else has finished', () => {
    const clock = vi.spyOn(globalThis, 'setTimeout')
    const done = vi.fn()
    const page = mount(Finale)
    const now = over({ watching: ['me', 'bea'] })
    const show = (watching: string[]) => page.render({ state: structuredClone({ ...now, result: { ...now.result!, watching } }), myId: 'me', onDone: done })
    show(['me', 'bea'])
    show(['me'])
    expect(clock.mock.calls.filter(([, ms]) => ms === finalePages(now)[0].ms)).toHaveLength(1)
    page.unmount()
    clock.mockRestore()
  })
  it('stops once somebody goes back to read one again', async () => {
    const { page, done } = start()
    page.now().next()
    await vi.waitFor(() => expect(page.now().at).toBe(1))
    page.now().back()
    await wait(400)
    expect(page.now().at).toBe(0)
    expect(done).not.toHaveBeenCalled()
    page.unmount()
  })
})

describe('the last screen', () => {
  it('shows the end to whoever was there, and the results to anybody else', () => {
    expect(words(<WinScreen state={over({ watching: ['me'] })} myId="me" />)).toContain('Skip to the results')
    const back = words(<WinScreen state={over({ watching: ['bea'] })} myId="me" />)
    for (const part of ['Bea wins with 129 points', 'A dream come true made the biggest difference', 'Bea is still seeing how it ended']) expect(back).toContain(part)
    expect(back).not.toContain('Carry on living')
  })
  it('offers to play on, and asks everybody', () => {
    const page = (patch: Partial<Result>, id = 'me') => words(<CarryOn state={over(patch)} myId={id} />)
    expect(page({})).toContain('Carry on living')
    const asked = { carryOn: { byId: 'bea', yes: ['bea'], waiting: ['me'] } }
    expect(page(asked)).toContain('Bea would like to carry on living, with this result kept safe. Will you?')
    expect(page(asked)).toContain('No, thank you')
    expect(page(asked, 'bea')).toContain('Waiting for Marlowe.')
  })
  it('shares a win between everybody who has one', () => {
    expect(words(<WinScreen state={over({ winnerIds: ['bea', 'me'], decided: 'shared' })} myId="me" />)).toContain('You and Bea share the win with 129 points each')
  })
})
