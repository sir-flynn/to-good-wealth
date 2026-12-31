import { renderToStaticMarkup } from 'react-dom/server'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import type { Epilogue, GameState, Result, Score } from '../../net/protocol'
import { beforeSecrets, bySeat, finalePages } from '../logic/finale'
import { sourcesAmong } from '../logic/points'
import { mount } from '../logic/testMount'
import { player, state } from '../logic/testState'
import { CarryOn } from './CarryOn'
import { Finale } from './Finale'
import { FinaleContent } from './FinaleContent'
import { FinalStandings } from './FinalStandings'
import { Podium } from './Podium'
import { usePages } from './usePages'
import { WinScreen } from './WinScreen'

vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

const words = (node: ReactNode) => renderToStaticMarkup(node).replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ')
const me = player({ ring: 'outer' })
const bea = player({ id: 'bea', name: 'Bea', ring: 'outer' })
const score = (playerId: string, name: string, patch: Partial<Score> = {}): Score => ({ playerId, name, freedom: 10, dream: 0, kept: 5, reputation: 10, total: 25, ...patch })
const years = (playerId: string, name: string, patch: Partial<Epilogue> = {}): Epilogue => ({ playerId, name, lines: ['One.', 'Two.', 'Three.'], ...patch })
const scores = [score('bea', 'Bea', { dream: 20, total: 45 }), score('me', 'Marlowe')]
const places = [
  { playerId: 'bea', place: 1, by: 'dream' as const, moments: [{ kind: 'dream' as const, round: 9, what: 'Starbonne' }] },
  { playerId: 'me', place: 2, by: 'reputation' as const, moments: [{ kind: 'back' as const, round: 7, amount: 10, what: 'broke' }] },
]
const result = (patch: Partial<Result> = {}): Result => ({ winnerIds: ['bea'], scores, decided: 'dream', loose: [], places, epilogues: [years('me', 'Marlowe'), years('bea', 'Bea')], ...patch })
const over = (patch: Partial<Result> = {}, more: Partial<GameState> = {}) =>
  state([me, bea], { phase: 'over', winnerId: 'bea', winner: { name: 'Bea', dreamId: 'starbonne', stamps: [], points: 45 }, scores, closing: { left: 0 }, result: result(patch), ...more })

describe('the pages of the end', () => {
  const time = (r: Result) => finalePages({ result: r }).reduce((sum, { ms }) => sum + ms, 0)
  const six = {
    scores: Array.from({ length: 6 }, (_, i) => score(`p${i}`, `P${i}`)), epilogues: Array.from({ length: 6 }, (_, i) => years(`p${i}`, `P${i}`)),
    places: Array.from({ length: 6 }, (_, i) => ({ playerId: `p${i}`, place: i + 1, by: 'kept' as const })),
  }
  const loose = (n: number) => Array.from({ length: n }, () => ({ kind: 'news' as const, playerId: 'me', text: 'It came out.', change: -4 }))

  it('come in order: the day, the cases, the count, the secrets, whoever had gone and then the places from last to first', () => {
    const ends = [...loose(1), { kind: 'suit' as const, playerId: 'me', text: 'It was heard.' }]
    const pages = finalePages({ result: result({ loose: ends, epilogues: [...result().epilogues, years('x', 'X', { left: true })] }) })
    expect(pages.map(({ kind }) => kind)).toEqual(['day', 'suit', 'count', 'secret', 'left', 'place', 'place'])
    expect(pages.flatMap((page) => (page.kind === 'place' ? [page.finisher.placing.playerId] : []))).toEqual(['me', 'bea'])
    expect(finalePages({})).toEqual([])
  })
  it('take about 45 seconds for two and never more than 90', () => {
    expect(time(result())).toBeLessThanOrEqual(46_000)
    expect(time(result({ loose: loose(2) }))).toBeLessThanOrEqual(47_000)
    expect(time(result(six))).toBeLessThanOrEqual(90_000)
    expect(time(result({ ...six, epilogues: [...six.epilogues, years('x', 'X', { left: true, lines: ['Gone.'] })], loose: loose(12) }))).toBeLessThanOrEqual(90_000)
  })
  it('gives the podium longer than the places below it', () => {
    const [sixth, , , third, , first] = finalePages({ result: result(six) }).filter(({ kind }) => kind === 'place')
    expect(third.ms).toBeGreaterThan(sixth.ms)
    expect(first.ms).toBe(third.ms)
  })
  it('show the count in the order of the seats, with only the parts that anybody has', () => {
    expect(bySeat(scores, [me, bea]).map(({ playerId }) => playerId)).toEqual(['me', 'bea'])
    expect(sourcesAmong(scores).map(({ name }) => name)).toEqual(['Freedom', 'Dream', 'Business and property', 'Name'])
  })
  it('keep a secret out of the count, and then show what it cost and who that puts in front', () => {
    const secret = { kind: 'news' as const, playerId: 'bea', text: 'It came out.', change: -30, points: -25, order: ['me', 'bea'] }
    const now = over({ scores: [score('me', 'Marlowe'), score('bea', 'Bea', { dream: 20, reputation: -15, total: 20 })], before: ['bea', 'me'], loose: [secret] })
    expect(beforeSecrets(now.result!).map(({ name, total }) => `${name} ${total}`)).toEqual(['Marlowe 25', 'Bea 45'])
    const pages = finalePages(now)
    const said = (kind: string) => words(<FinaleContent page={pages.find((page) => page.kind === kind)!} state={now} myId="me" still />)
    expect(said('count')).toContain('Bea 45')
    for (const part of ['Bea kept something quiet', 'That costs 25 points.', 'That changes the order. You are in front.', '1 Marlowe (you) 25 2 Bea 20']) expect(said('secret')).toContain(part)
  })
  it('say what each is about', () => {
    const now = over({ loose: loose(1) })
    const pages = finalePages(now).map((page) => words(<FinaleContent page={page} state={now} myId="me" still />))
    for (const [i, part] of ['The last day', 'Bea 45', 'It came out. Reputation -4. It costs no points.', 'Second, with 25 points You', 'First, with 45 points Bea wins A dream come true made the biggest difference.'].entries()) expect(pages[i]).toContain(part)
    expect(pages[1].indexOf('Marlowe')).toBeLessThan(pages[1].indexOf('Bea'))
    for (const part of ['A good name did most for you.', 'Round 7 Came back from going broke', 'Ten years on One. Two. Three.']) expect(pages[3]).toContain(part)
    expect(pages[4]).not.toContain('did most for them') // it has just been said
    for (const part of ['Round 9 Bought Starbonne']) expect(pages[4]).toContain(part)
  })
})

it('does not give away who shares the first place before both are known', () => {
  const now = over({ winnerIds: ['bea', 'me'], decided: 'shared', places: places.map((each) => ({ ...each, place: 1 })) })
  const [earlier, last] = finalePages(now).filter(({ kind }) => kind === 'place').map((page) => words(<FinaleContent page={page} state={now} myId="me" still />))
  expect(earlier).toContain('First, and not alone')
  expect(earlier).not.toContain('Bea')
  expect(last).toContain('You and Bea share the win')
})

describe('the podium', () => {
  const seat = (id: string, name: string) => player({ id, name })
  const three = [bea, me, seat('cal', 'Cal'), seat('dot', 'Dot')]
  const on = (order: [string, number][], known?: string[]) => {
    const now = { ...over({ scores: order.map(([id]) => score(id, three.find((each) => each.id === id)!.name)), places: order.map(([playerId, place]) => ({ playerId, place, by: 'kept' as const })) }), players: three }
    return words(<Podium state={now} myId="me" known={known} />)
  }
  it('has the first in the middle, and leaves out whoever came below third', () => {
    const page = on([['bea', 1], ['cal', 2], ['me', 3], ['dot', 4]])
    expect(page.indexOf('Cal')).toBeLessThan(page.indexOf('Bea'))
    expect(page.indexOf('Bea')).toBeLessThan(page.indexOf('You'))
    expect(page).not.toContain('Dot')
  })
  it('names nobody whose place is not known yet', () => {
    const page = on([['bea', 1], ['cal', 2], ['me', 3]], ['me'])
    expect(page).toContain('You')
    expect(page).not.toMatch(/Bea|Cal/)
    expect(page).toContain('first, not known yet')
  })
  it('says who is a bot, there and in the standings', () => {
    const now = { ...over(), players: [me, { ...bea, bot: true }] }
    expect(words(<Podium state={now} myId="me" />)).toContain('Bea (bot)')
    expect(words(<FinalStandings state={now} myId="me" />)).toMatch(/Marlowe \(you\) 25/)
    expect(words(<FinalStandings state={now} myId="me" />)).toContain('Bea (bot)')
  })
  it('lets two share the highest step', () => {
    expect(on([['bea', 1], ['me', 1], ['cal', 3]])).not.toContain('second')
  })
  it('is only as wide as the table', () => {
    expect(on([['bea', 1], ['me', 2]])).not.toContain('third')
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
    for (const part of ['Bea wins with 45 points', 'A dream come true made the biggest difference', 'Bea is still seeing how it ended']) expect(back).toContain(part)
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
  it('counts the others where their names would leave no room for the results', () => {
    const ids = ['p1', 'p2', 'p3']
    const now = over({ carryOn: { byId: 'me', yes: ['me'], waiting: ids } })
    const page = words(<CarryOn state={{ ...now, players: [me, ...ids.map((id) => player({ id, name: `Somebody ${id}` }))] }} myId="me" />)
    expect(page).toContain('Waiting for 3 of you.')
    expect(page).not.toContain('Somebody')
  })
  it('shares a win between everybody who has one', () => {
    expect(words(<WinScreen state={over({ winnerIds: ['bea', 'me'], decided: 'shared' })} myId="me" />)).toContain('You and Bea share the win with 45 points each')
  })
})
