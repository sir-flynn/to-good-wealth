import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { choosingExample, tooFewExample } from '../net/choosing.example'
import type { Choosing, GameState, Mine, Result } from '../net/protocol'
import { useGame } from '../net/store'
import { mount } from '../ui/logic/testMount'
import { player, race, state } from '../ui/logic/testState'
import { choosingBetter, deletePastGames, gameToKeep, keepGame, type PastGame, pastGames, useKeepGame } from './keptGames'
import { PastGamesButton, PastGamesList } from './PastGames'

vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

const KEY = 'tgw-past-games'
let items: Map<string, string>
let tab: Map<string, string>
beforeEach(() => {
  items = new Map()
  tab = new Map()
  vi.stubGlobal('sessionStorage', { getItem: (key: string) => tab.get(key) ?? null, setItem: (key: string, value: string) => void tab.set(key, value) })
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    removeItem: (key: string) => void items.delete(key),
  })
  useGame.setState({ mine: null })
})

const words = (node: React.ReactNode) => renderToStaticMarkup(node).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
const result: Result = { winnerIds: ['bea'], scores: [], decided: '', loose: [], epilogues: [], places: [{ playerId: 'bea', place: 1, by: 'dream' }, { playerId: 'me', place: 2, by: 'kept' }] }
const over = (patch: Partial<GameState> = {}) => state([player(), player({ id: 'bea', name: 'Bea' })], { phase: 'over', race: race({ length: 'short' }), result, ...patch })
const game = (id: string, lost = 0, patch: Partial<PastGame> = {}): PastGame => ({ id, date: '2026-12-31', length: 'normal', place: 1, score: 100 - lost, judged: 12, kinds: [{ kind: 'deal', judged: 12, stake: 100, lost }], ...patch })
const many = (n: number, lost: number, name: string) => Array.from({ length: n }, (_, i) => game(`${name}${i}`, lost))

describe('what is kept', () => {
  it('is the day, the length, the place, the score and the sums, and nothing that names anybody', () => {
    const kept = gameToKeep(choosingExample, over(), 'me', new Date(2026, 11, 3, 23, 59))
    expect(kept).toEqual({ id: choosingExample.id, date: '2026-12-03', length: 'short', place: 2, score: 74, judged: 17, kinds: choosingExample.kinds })
    expect(JSON.stringify(kept)).not.toMatch(/Marlowe|Bea|Biscuit|ABCD/)
  })
  it('is there again afterwards, newest first and never twice', () => {
    for (const each of [game('a'), game('b'), game('a', 50)]) keepGame(each)
    expect(pastGames()).toEqual([game('b'), game('a')])
  })
  it('is the last fifty', () => {
    for (const each of many(52, 0, 'g')) keepGame(each)
    expect(pastGames()).toHaveLength(50)
    expect(pastGames()[0].id).toBe('g51')
    expect(pastGames().at(-1)!.id).toBe('g2')
  })
  it('is kept without a score where there were too few choices', () => {
    keepGame(gameToKeep(tooFewExample, over({ race: undefined, result: { ...result, places: undefined } }), 'me'))
    expect(pastGames()).toHaveLength(1)
    expect(pastGames()[0].score).toBeUndefined()
  })
  it('can be deleted', () => {
    keepGame(game('a'))
    expect(deletePastGames()).toBe(true)
    expect(pastGames()).toEqual([])
    expect(items.has(KEY)).toBe(false)
  })
  it('leaves out what it cannot read', () => {
    for (const broken of ['{', 'null', '7', '{"id":"a"}']) {
      items.set(KEY, broken)
      expect(pastGames()).toEqual([])
    }
    items.set(KEY, JSON.stringify([null, 3, { id: 'x' }, { ...game('y'), date: 'soon' }, { ...game('z'), kinds: [null] }, { ...game('w'), place: 'first' }, { ...game('v'), length: 'endless' }, game('a')]))
    expect(pastGames()).toEqual([game('a')])
  })
  it('does without a browser that keeps nothing', () => {
    const refuse = () => { throw new Error('No storage') }
    vi.stubGlobal('localStorage', { getItem: refuse, setItem: refuse, removeItem: refuse })
    keepGame(game('a'))
    expect(pastGames()).toEqual([])
    expect(deletePastGames()).toBe(false)
  })
})

describe('keeping it', () => {
  const tell = (chose?: Choosing) => useGame.setState({ mine: chose ? ({ chose } as Mine) : null })
  const watch = (now: GameState | null) => {
    const page = mount(({ state }: { state: GameState | null }) => useKeepGame(state, 'me'))
    page.render({ state: now })
    return page
  }
  it('waits for the result', () => {
    tell(choosingExample)
    const page = watch(over({ phase: 'roll', result: undefined }))
    expect(pastGames()).toEqual([])
    page.render({ state: over() })
    expect(pastGames().map(({ id }) => id)).toEqual([choosingExample.id])
    page.unmount()
  })
  it('happens once, through every message, a reload and playing on, and again for a rematch', () => {
    tell(choosingExample)
    const first = watch(over())
    first.render({ state: over({ encore: { rounds: 3 }, phase: 'roll' }) })
    first.unmount()
    const page = watch(over())
    expect(pastGames()).toHaveLength(1)
    tell({ ...choosingExample, id: 'next' })
    page.render({ state: over() })
    expect(pastGames().map(({ id }) => id)).toEqual(['next', choosingExample.id])
    page.unmount()
  })
  it('does not bring back what was deleted in another tab', () => {
    tell(choosingExample)
    const page = watch(over())
    deletePastGames()
    page.render({ state: over() })
    expect(pastGames()).toEqual([])
    page.unmount()
  })
  it('does not bring back what was deleted when a tab at the end of the game is loaded again', () => {
    tell(choosingExample)
    watch(over()).unmount()
    deletePastGames()
    const page = watch(over())
    expect(pastGames()).toEqual([])
    tell({ ...choosingExample, id: 'next' })
    page.render({ state: over() })
    expect(pastGames().map(({ id }) => id)).toEqual(['next'])
    page.unmount()
  })
  it('tries again after a reload if the browser had no room, and does without a memory of the tab', () => {
    tell(choosingExample)
    const storage = localStorage
    vi.stubGlobal('localStorage', { ...storage, setItem() { throw new Error('full') } })
    watch(over()).unmount()
    vi.stubGlobal('localStorage', storage)
    const refuse = () => { throw new Error('No storage') }
    vi.stubGlobal('sessionStorage', { getItem: refuse, setItem: refuse })
    watch(over()).unmount()
    expect(pastGames()).toHaveLength(1)
  })
  it('keeps nothing where the server sent no report', () => {
    watch(over()).unmount()
    expect(items.size).toBe(0)
  })
})

describe('choosing better', () => {
  it('is said of ten games against the ten before, from ten points on', () => {
    expect(choosingBetter([...many(10, 30, 'now'), ...many(10, 40, 'then')])).toBe(true)
    expect(choosingBetter([...many(10, 31, 'now'), ...many(10, 40, 'then')])).toBe(false)
    expect(choosingBetter([...many(10, 30, 'now'), ...many(9, 90, 'then')])).toBe(false)
  })
  it('looks at no games older than that', () => {
    expect(choosingBetter([...many(10, 30, 'now'), ...many(10, 30, 'then'), ...many(20, 90, 'long ago')])).toBe(false)
  })
  it('leaves out games with too few choices', () => {
    const few = Array.from({ length: 5 }, (_, i) => game(`few${i}`, 100, { score: undefined, judged: 2 }))
    expect(choosingBetter([...few, ...many(10, 30, 'now'), ...many(10, 40, 'then')])).toBe(true)
    expect(choosingBetter([...few, ...many(5, 30, 'now'), ...many(10, 40, 'then')])).toBe(false)
  })
  it('counts a game by what was at stake in it', () => {
    const big = game('big', 0, { kinds: [{ kind: 'deal', judged: 30, stake: 900, lost: 0 }] })
    expect(choosingBetter([big, ...many(9, 60, 'now'), ...many(10, 60, 'then')])).toBe(true)
  })
  it('says nothing of games in which nothing was at stake', () => {
    expect(choosingBetter(Array.from({ length: 20 }, (_, i) => game(`${i}`, 0, { kinds: [] })))).toBe(false)
  })
  it('never says worse', () => {
    const page = (now: number, then: number) => words(<PastGamesList games={[...many(10, now, 'now'), ...many(10, then, 'then')]} onDelete={() => {}} />)
    expect(page(10, 60)).toContain('You are choosing better.')
    expect(page(60, 10)).not.toMatch(/worse|better/)
  })
})

describe('on the first page', () => {
  it('there is no way to them until there is one', () => {
    expect(words(<PastGamesButton className="" />)).toBe('')
    keepGame(game('a'))
    expect(words(<PastGamesButton className="" />)).toContain('Games on this device')
  })
  it('says how each went', () => {
    const page = words(<PastGamesList games={[game('a', 26, { place: 2, length: 'short' }), game('b', 0, { score: undefined, judged: 3, place: undefined, length: undefined })]} onDelete={() => {}} />)
    expect(page).toContain('31 Dec 2026 Short Second 12 74')
    expect(page).toContain('31 Dec 2026 3 Too few')
    expect(page).toContain('Delete them all')
  })
  it('says so if the browser will not delete them', () => {
    const refused = words(<PastGamesList games={many(2, 0, 'g')} refused onDelete={() => {}} />)
    expect(refused).toContain('Your browser would not delete them.')
    expect(refused).toContain('31 Dec 2026')
    expect(words(<PastGamesList games={many(2, 0, 'g')} onDelete={() => {}} />)).not.toContain('would not delete')
    keepGame(game('a'))
    vi.stubGlobal('localStorage', { ...localStorage, removeItem() {} }) // one that says nothing about it
    expect(deletePastGames()).toBe(false)
  })
  it('says so once they have gone', () => {
    expect(words(<PastGamesList games={[]} onDelete={() => {}} />)).toContain('No past games are kept on this device.')
  })
})
