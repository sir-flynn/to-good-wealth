import { expect, it } from 'vitest'
import type { Holding } from '../../net/protocol'
import { Buyers, changesIn, type Change } from './changes'
import { flat, table, terrace, told } from './stories'

const seen = (changes: Change[]) => changes.map(({ what, how, block }) => [what, how, block])
const five = (from = 0): Holding[] => Array.from({ length: 5 }, (_, i) => flat(`f${i + from}`, i + from))
const one = (was: Holding[], now: Holding[], happened: Parameters<typeof changesIn>[2]) => changesIn(table({ me: was }), table({ me: now }), happened)

it('has the first thing somebody buys go up slowly, under the light, and later ones faster', () => {
  const [news] = one([], [flat('a', 0)], [told('deal-bought', 'me', flat('a', 0))])
  expect(seen(news.changes)).toEqual([['bought', 'rises', 0]])
  expect(news).toMatchObject({ playerId: 'me', first: true, good: false, seconds: 5.2, rank: { was: 'hamlet', now: 'hamlet' } })
  expect(news.changes[0].beacon).toBe(true)
  expect(one([flat('a', 0)], [flat('a', 0), flat('b', 1)], [told('deal-bought', 'me', flat('b', 1))])[0]).toMatchObject({ first: false, seconds: 3.2 })
})

it('does not count what everybody is dealt as the first thing bought', () => {
  const race = { headStart: true } as never
  const [dealt, more] = [[flat('a', 0), flat('b', 1)], [flat('a', 0), flat('b', 1), flat('c', 2)]]
  expect(changesIn(table({ me: dealt }, { race }), table({ me: more }, { race }), [told('deal-bought', 'me', flat('c', 2))])[0].first).toBe(true)
})

it('has only one first thing to a player and a game, whatever they sell', () => {
  const buyers = new Buyers()
  let now = table({ me: [], bea: [] })
  const isFirst = (owned: Record<string, Holding[]>, happened: Parameters<typeof changesIn>[2], more: Parameters<typeof table>[1] = {}) => {
    const [before, after] = [now, (now = table(owned, more))]
    buyers.meet(after)
    const news = changesIn(before, after, happened, buyers)
    buyers.note(after, happened)
    return news.map(({ playerId, first }) => [playerId, first])
  }
  const [a, b] = [flat('a', 0), flat('b', 1)]
  expect(isFirst({ me: [a], bea: [] }, [told('deal-bought', 'me', a)])).toEqual([['me', true]])
  expect(isFirst({ me: [], bea: [] }, [told('sold', 'me', a)])).toEqual([['me', false]])
  expect(isFirst({ me: [b], bea: [] }, [told('deal-bought', 'me', b)])).toEqual([['me', false]])
  expect(isFirst({ me: [b], bea: [a] }, [told('deal-bought', 'bea', a)])).toEqual([['bea', true]])
  // a rematch in the same room, whether or not the lobby was seen
  isFirst({ me: [], bea: [] }, [], { turnNo: 9 })
  isFirst({ me: [], bea: [] }, [], { turnNo: 1 })
  expect(isFirst({ me: [a], bea: [] }, [told('deal-bought', 'me', a)])).toEqual([['me', true]])
  isFirst({ me: [], bea: [] }, [], { code: 'WXYZ' })
  expect(isFirst({ me: [a], bea: [] }, [told('deal-bought', 'me', a)], { code: 'WXYZ' })).toEqual([['me', true]])
})

it('takes somebody who already has something when a page arrives to have bought it', () => {
  const buyers = new Buyers()
  const [had, sold] = [table({ me: [flat('a', 0)] }), table({ me: [] })]
  buyers.note(had, [])
  expect(buyers.has('me')).toBe(true)
  buyers.note(sold, [])
  expect(buyers.has('me')).toBe(true)
})

it('shows a snag only once the building stands', () => {
  const thing = terrace('a', 3, { snag: 'Damp' })
  const [{ changes, seconds }] = one([], [thing], [told('deal-bought', 'me', thing), told('deal-snag', 'me', thing)])
  expect(seen(changes)).toEqual([['bought', 'rises', 3], ['snag', 'changes', 3]])
  expect(changes[1].wait).toBe(5.2)
  expect(changes[1].beacon).toBe(false)
  expect(seconds).toBe(6.2)
})

it('begins two things on two blocks one after the other, and both are seen', () => {
  const [a, b] = [flat('a', 0), flat('b', 1)]
  const [{ changes }] = one([], [a, b], [told('deal-bought', 'me', a), told('deal-bought', 'me', b)])
  expect(changes.map(({ block, wait }) => [block, wait])).toEqual([[0, 0], [1, 0.6]])
})

it('shows what two players bought at once in each of their towns', () => {
  const [a, b] = [flat('a', 0), flat('b', 0)]
  const news = changesIn(table({ me: [], bea: [] }), table({ me: [a], bea: [b] }), [told('deal-bought', 'bea', b), told('deal-bought', 'me', a)])
  expect(news.map(({ playerId, changes }) => [playerId, changes.length])).toEqual([['me', 1], ['bea', 1]])
})

it('takes away what is sold without any light on it', () => {
  const [{ changes }] = one([flat('a', 0), flat('b', 1)], [flat('b', 1)], [told('sold', 'me', flat('a', 0), { result: 'quick' })])
  expect(seen(changes)).toEqual([['sold', 'leaves', 0]])
  expect(changes[0].beacon).toBe(false)
})

it('clears a plot before something new is built on it', () => {
  const [{ changes }] = one([flat('a', 0)], [terrace('b', 0)], [told('sold', 'me', flat('a', 0)), told('deal-bought', 'me', terrace('b', 0))])
  expect(seen(changes)).toEqual([['sold', 'leaves', 0], ['bought', 'rises', 0]])
  expect(changes[1].wait).toBe(changes[0].seconds)
})

it('leaves out what came and went between two states', () => {
  expect(one([], [], [told('deal-bought', 'me', flat('a', 0)), told('sold', 'me', flat('a', 0))])).toEqual([])
})

it('ends with the new rank, straight after what brought it', () => {
  const [{ changes, rank, seconds }] = one(five(), [...five(), flat('new', 5)], [told('deal-bought', 'me', flat('new', 5))])
  expect(rank).toEqual({ was: 'hamlet', now: 'town' })
  expect(changes.map(({ what, wait }) => [what, wait])).toEqual([['bought', 0], ['rank-up', 3.2]])
  expect(seconds).toBeCloseTo(4.8)
})

it('lets a rank go first and without a word when something is sold', () => {
  const [{ changes, rank }] = one([...five(), flat('old', 5)], five(), [told('sold', 'me', flat('old', 5))])
  expect(rank).toEqual({ was: 'town', now: 'hamlet' })
  expect(changes.map(({ what, wait, seconds, beacon }) => [what, wait, seconds, beacon])).toEqual([['rank-down', 0, 0, false], ['sold', 0, 1.8, false]])
})

it('lets everything go together in a fresh start, in the order of the plots', () => {
  const lost = [flat('c', 2), flat('a', 0), flat('b', 1)]
  const [{ changes, seconds, freshStart }] = one(lost, [], [told('fresh-start', 'me'), ...lost.map((thing) => told('sold', 'me', thing))])
  expect(freshStart).toBe(true)
  expect(seconds).toBe(2.6)
  const leaving = changes.filter(({ how }) => how === 'leaves').sort((a, b) => a.wait - b.wait)
  expect(leaving.map(({ block }) => block)).toEqual([0, 1, 2])
  expect(Math.max(...leaving.map(({ wait, seconds }) => wait + seconds))).toBeCloseTo(2.6)
  expect(one([], [], [told('fresh-start', 'me')])[0]).toMatchObject({ changes: [], freshStart: true })
})

it.each([
  ['works-started', { works: { level: 1, cheap: false } }, 'works', 'changes', false], ['works-done', { level: 1 }, 'done', 'stretches', true],
  ['grown', { stage: 1 }, 'grown', 'stretches', true], ['floated', { stage: 2 }, 'floated', 'stretches', true],
  ['run-down', { runDown: true }, 'run-down', 'changes', false], ['mended', {}, 'mended', 'changes', false],
] as const)('has a way to show %s', (kind, now, what, how, beacon) => {
  const [{ changes }] = one([flat('a', 4)], [flat('a', 4, now as Partial<Holding>)], [told(kind, 'me', flat('a', 4))])
  expect(changes).toMatchObject([{ what, how, block: 4, beacon }])
})

it('does not stretch what has not grown', () => {
  expect(one([flat('a', 4, { level: 1 })], [flat('a', 4, { level: 1 })], [told('works-done', 'me', flat('a', 4))])[0].changes[0].how).toBe('changes')
})

it('puts dust from next door on the washing of whoever suffers it', () => {
  const both = { me: [flat('a', 0)], bea: [flat('b', 7)] }
  const [{ playerId, changes }] = changesIn(table(both), table(both), [told('harmed', 'me', flat('b', 7), { otherId: 'bea' })])
  expect(playerId).toBe('bea')
  expect(seen(changes)).toEqual([['harmed', 'stays', 7]])
})

it('has nothing to show somebody who arrives late, in another game, or for whoever has left', () => {
  const [was, now] = [table({ me: [], bea: [] }), table({ me: [flat('a', 0)], bea: [] })]
  expect(changesIn(was, now, [])).toEqual([])
  expect(changesIn({ ...was, code: 'WXYZ' }, now, [told('deal-bought', 'me', flat('a', 0))])).toEqual([])
  expect(changesIn(was, table({ bea: [] }), [told('deal-bought', 'me', flat('a', 0))])).toEqual([])
})
