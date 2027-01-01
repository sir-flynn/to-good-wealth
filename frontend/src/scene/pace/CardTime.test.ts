import { expect, it, vi } from 'vitest'
import { CardTime } from './CardTime'

function card(times: number[], { timer = true, disjoint = false } = {}) {
  const kept = new Set<object>()
  const gl = {
    QUERY_RESULT_AVAILABLE: 1, QUERY_RESULT: 2, getExtension: () => (timer ? { TIME_ELAPSED_EXT: 3, GPU_DISJOINT_EXT: 4 } : null),
    createQuery: () => { const query = { ms: times.shift() ?? 10 }; kept.add(query); return query },
    beginQuery: vi.fn(), endQuery: vi.fn(), deleteQuery: (query: object) => kept.delete(query),
    getQueryParameter: (query: { ms: number }, what: number) => (what === 1 ? true : query.ms * 1e6), getParameter: () => disjoint,
  } as unknown as WebGL2RenderingContext
  return { time: new CardTime(gl), kept }
}
const draw = (time: CardTime, pictures: number) => {
  let found: number | null = null
  for (let i = 0; i < pictures; i++) {
    found ??= time.read()
    time.begin()
    time.end()
  }
  return found ?? time.read()
}

it('gives the middle of a few pictures, after the first ones, and leaves nothing behind', () => {
  const { time, kept } = card([40, 41, 39, 300, 40, 42, 38, 40, 1])
  expect(draw(time, 10)).toBeNull()
  expect(draw(time, 10)).toBe(40)
  expect([time.over, kept.size]).toEqual([true, 0])
})

it('says nothing where the browser cannot tell, or while something else has the card', () => {
  expect(draw(card([], { timer: false }).time, 50)).toBeNull()
  expect(draw(card([], { disjoint: true }).time, 50)).toBeNull()
})

it('can be stopped halfway', () => {
  const { time, kept } = card([])
  draw(time, 9)
  time.begin()
  time.stop()
  expect(kept.size).toBe(0)
})
