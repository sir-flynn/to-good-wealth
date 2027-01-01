import { afterEach, expect, it, vi } from 'vitest'
import { CardTime, cardTime } from './CardTime'
import { isMoving } from './leases'
import { Load } from './Load'

afterEach(() => { cardTime.now = null; vi.useRealTimers() })

function card(ms: () => number, timer = true) {
  const gl = {
    QUERY_RESULT_AVAILABLE: 1, QUERY_RESULT: 2, getExtension: () => (timer ? { TIME_ELAPSED_EXT: 3, GPU_DISJOINT_EXT: 4 } : null),
    createQuery: () => ({ ms: ms() }), beginQuery() {}, endQuery() {}, deleteQuery() {}, getParameter: () => false,
    getQueryParameter: (query: { ms: number }, what: number) => (what === 1 ? true : query.ms * 1e6),
  } as unknown as WebGL2RenderingContext
  return { gl, load: new Load(gl) }
}
/** What it says while pictures are drawn so far apart. */
function draw(load: Load, apart: number, seconds: number) {
  const said: boolean[] = []
  vi.useFakeTimers({ now: 0 })
  for (let now = 1; now < seconds * 1000; now += apart) {
    vi.advanceTimersByTime(apart)
    cardTime.now?.begin()
    const found = load.look(now, apart)
    if (found !== null) said.push(found)
    cardTime.now?.end()
  }
  return said
}

it('goes by what the card takes, and not by how far apart the pictures are', () => {
  expect(new Set(draw(card(() => 40).load, 50, 20))).toEqual(new Set([true]))
  cardTime.now = null
  expect(new Set(draw(card(() => 9).load, 50, 20))).toEqual(new Set([false])) // the page itself is slow, and fewer dots would not help
})

it('counts only what was slow at full pace, as a card that has little to do takes its time', () => {
  const lazy = card(() => (isMoving() ? 12 : 30)).load
  expect(new Set(draw(lazy, 33, 60))).toEqual(new Set([false]))
})

it('looks often while the card is too slow, and now and then once it is known to keep up', () => {
  const slow = draw(card(() => 40).load, 33, 120)
  cardTime.now = null
  const well = draw(card(() => 20).load, 33, 120)
  expect(slow.length).toBeGreaterThan(25)
  expect(well.length).toBeLessThan(25)
})

it('goes by the time between pictures where the browser cannot tell', () => {
  expect(new Set(draw(card(() => 0, false).load, 50, 20))).toEqual(new Set([true]))
  cardTime.now = null
  expect(new Set(draw(card(() => 0, false).load, 1000 / 30, 20))).toEqual(new Set([false]))
})

it('stands back for whoever tries out a level, and lets go of the card when it is stopped', () => {
  const { gl, load } = card(() => 40)
  draw(load, 33, 0.1)
  expect(cardTime.now).not.toBeNull()
  const trial = cardTime.now = new CardTime(gl)
  expect(draw(load, 33, 0.3)).toEqual([])
  load.stop()
  expect(cardTime.now).toBe(trial)
  cardTime.now = null
  draw(load, 33, 0.1)
  load.stop()
  expect(cardTime.now).toBeNull()
})
