import { expect, it, vi } from 'vitest'
import type { WebGLRenderer } from 'three'
import { thrift } from '../stage/thrift'
import { Backlog, backlog as shared, giveWay, oneAtATime } from './backlog'

function card() {
  const done = new Set<object>()
  const kept = new Set<object>()
  const gl = {
    SYNC_GPU_COMMANDS_COMPLETE: 1, SYNC_STATUS: 2, SIGNALED: 3, flush: vi.fn(),
    fenceSync: () => { const sync = {}; kept.add(sync); return sync },
    deleteSync: (sync: object) => { kept.delete(sync) },
    getSyncParameter: (sync: object) => (done.has(sync) ? 3 : 0),
  } as unknown as WebGL2RenderingContext
  return { gl, kept, finish: () => { for (const sync of kept) done.add(sync) } }
}

it('says nothing until it is asked to watch', () => {
  const backlog = new Backlog()
  backlog.drew(0)
  expect(backlog.full(1)).toBe(false)
})

it('has the page wait while the card still draws three pictures, and go on once it has caught up', () => {
  const backlog = new Backlog()
  const { gl, kept, finish } = card()
  backlog.watch(gl)
  backlog.drew(0)
  expect(backlog.full(16)).toBe(false)
  backlog.drew(16)
  expect(backlog.full(33)).toBe(false)
  backlog.drew(33)
  expect(backlog.full(50)).toBe(true)
  finish()
  expect(backlog.full(66)).toBe(false)
  expect(kept.size).toBe(0)
})

it('lets only one picture wait while somebody asks for that, and three again afterwards', () => {
  const backlog = new Backlog()
  const { gl } = card()
  const stop = backlog.watch(gl, 1)
  backlog.drew(0)
  expect(backlog.full(16)).toBe(true)
  stop()
  backlog.watch(gl)
  backlog.drew(16)
  expect(backlog.full(33)).toBe(false)
})

it('never waits for long, and leaves nothing on the card', () => {
  const backlog = new Backlog()
  const { gl, kept } = card()
  const stop = backlog.watch(gl)
  backlog.drew(0)
  backlog.drew(1)
  backlog.drew(2)
  expect(backlog.full(300)).toBe(true)
  expect(backlog.full(500)).toBe(false)
  backlog.drew(500)
  stop()
  expect(kept.size).toBe(0)
  expect(backlog.full(501)).toBe(false)
})

/** Draws whenever it may for so many milliseconds, on a card that takes `cost` for each picture, and says how many refreshes went by and how many pictures were drawn. */
function drawBeside(cost: number, ms: number) {
  const backlog = new Backlog()
  const { gl, finish } = card()
  backlog.watch(gl)
  let [pictures, doneAt] = [0, Infinity]
  for (let now = 0; now < ms; now += 1000 / 60) {
    if (now >= doneAt) { finish(); doneAt = Infinity }
    if (backlog.full(now) || backlog.resting(now)) continue
    pictures++
    doneAt = now + cost
    backlog.drew(now)
  }
  return pictures
}

it('leaves a slow card half of its time for what is being made ready, and still draws at least once in a second and a half', () => {
  expect(drawBeside(300, 9000)).toBeCloseTo(15, -1)
  expect(drawBeside(300, 9000) * 300).toBeLessThan(9000 * 0.55)
  expect(drawBeside(2000, 9000)).toBeGreaterThanOrEqual(6)
})

it('never has somebody wait a quarter of a second for the next picture of a card that can draw it sooner', () => {
  for (const cost of [30, 60, 80, 100]) expect(drawBeside(cost, 10_000)).toBeGreaterThan(40)
})

it('draws again at once after a picture that was late for once', () => {
  const backlog = new Backlog()
  const { gl, finish } = card()
  backlog.watch(gl, 1)
  const draw = (at: number, took: number) => {
    backlog.drew(at)
    finish()
    expect(backlog.full(at + took)).toBe(false)
  }
  draw(0, 40)
  expect(backlog.resting(100)).toBe(true)
  expect(backlog.resting(121)).toBe(false)
  draw(200, 320)
  expect(backlog.resting(521)).toBe(false)
})

it('asks no more of a quick card than the pace of a busy board does', () => {
  expect(drawBeside(5, 1000)).toBeGreaterThanOrEqual(15)
})

it('goes on watching for whoever still wants it to', () => {
  const backlog = new Backlog()
  const { gl, kept } = card()
  const [one, other] = [backlog.watch(gl), backlog.watch(gl)]
  one()
  one()
  backlog.drew(0)
  expect(kept.size).toBe(1)
  other()
  expect(kept.size).toBe(0)
})

it('gives way until everything has been made ready', () => {
  const gl = { getContext: () => card().gl } as unknown as WebGLRenderer
  const [place, globe] = [giveWay(gl), giveWay(gl)]
  place()
  place()
  expect(thrift.busy).toBe(true)
  globe()
  expect(thrift.busy).toBe(false)
})

it('draws one picture at a time around a change of level, and a little longer', () => {
  vi.useFakeTimers()
  const gl = { getContext: () => one } as unknown as WebGLRenderer
  const { gl: one } = card()
  const settle = oneAtATime(gl)
  shared.drew(0)
  expect(shared.full(1)).toBe(true)
  settle()
  expect(shared.full(1)).toBe(true)
  vi.runAllTimers()
  expect(shared.full(1)).toBe(false)
  vi.useRealTimers()
})

it('has each who watches say how many pictures may wait, and forgets it with them', () => {
  const backlog = new Backlog()
  const { gl } = card()
  const change = backlog.watch(gl, 1)
  const globe = backlog.watch(gl)
  backlog.drew(0)
  expect(backlog.full(1)).toBe(true)
  change()
  expect(backlog.full(2)).toBe(false) // the level has settled, and the globe is still made
  const another = backlog.watch(gl, 1)
  expect(backlog.full(3)).toBe(true)
  another()
  globe()
})

it('lets no second picture pile up behind a slow one while only one may wait, and still does not wait for ever', () => {
  const backlog = new Backlog()
  const { gl } = card()
  backlog.watch(gl, 1)
  backlog.drew(0)
  expect(backlog.full(1500)).toBe(true)
  expect(backlog.full(2100)).toBe(false)
})
