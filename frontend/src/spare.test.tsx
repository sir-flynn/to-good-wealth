import { Suspense } from 'react'
import { renderToReadableStream } from 'react-dom/server'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { useGame } from './net/store'
import { keepAsking, spare, untilThere, useMissing } from './spare'

const { mendPage } = vi.hoisted(() => ({ mendPage: vi.fn() }))
vi.mock('./newRelease', async (original) => ({ ...await original<object>(), mendPage }))

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('window', new EventTarget())
})
afterEach(() => {
  useGame.setState({ status: 'idle' })
  useMissing.setState({ parts: [], waved: false })
  vi.useRealTimers()
  vi.unstubAllGlobals()
})
const noLine = () => Promise.reject(new Error('no line'))
const missing = () => useMissing.getState().parts.map(({ what }) => what)

it('asks again as soon as the line is back, and never has the page reload', async () => {
  const fetchIt = vi.fn(async () => 'the towns').mockImplementation(noLine)
  useGame.setState({ status: 'reconnecting' })
  const there = vi.fn()
  void untilThere('towns', fetchIt).then(there)
  await vi.advanceTimersByTimeAsync(60_000)
  expect([there.mock.calls, missing()]).toEqual([[], []]) // without a line there is nothing to say of it
  const before = fetchIt.mock.calls.length
  fetchIt.mockImplementation(async () => 'the towns')
  useGame.setState({ status: 'open' })
  await vi.advanceTimersByTimeAsync(0)
  expect(fetchIt).toHaveBeenCalledTimes(before + 1)
  expect(there).toHaveBeenCalledWith('the towns')
  expect(mendPage).not.toHaveBeenCalled()
})

it('offers what a browser will not ask for twice in words, which go once it is there', async () => {
  const fetchIt = vi.fn(async () => 'it').mockImplementation(noLine)
  useGame.setState({ status: 'open' })
  void untilThere('world', fetchIt)
  await vi.advanceTimersByTimeAsync(3_900)
  expect(missing()).toEqual([])
  await vi.advanceTimersByTimeAsync(200)
  expect(missing()).toEqual(['world'])
  useMissing.setState({ waved: true })
  await vi.advanceTimersByTimeAsync(120_000) // they have been told
  expect(useMissing.getState().waved).toBe(true)
  fetchIt.mockImplementation(async () => 'it')
  await vi.advanceTimersByTimeAsync(30_000)
  expect(missing()).toEqual([])
  expect(mendPage).not.toHaveBeenCalled()
})

it('tells nobody who has gone, and leaves no words behind', async () => {
  let come = (_: string) => {}
  const there = vi.fn()
  keepAsking('rooms', () => new Promise<string>((resolve) => { come = resolve }), there)()
  come('late')
  await vi.advanceTimersByTimeAsync(0)
  expect(there).not.toHaveBeenCalled()
  const stop = keepAsking('rooms', noLine, there)
  await vi.advanceTimersByTimeAsync(10_000)
  expect(missing()).toEqual(['rooms'])
  stop()
  expect(missing()).toEqual([])
  const unwanted = new AbortController()
  const asked = untilThere('rooms', noLine, unwanted.signal)
  unwanted.abort(new Error('not wanted'))
  await expect(asked).rejects.toThrow('not wanted')
})

it('draws a part once it has come, however often it did not', async () => {
  const fetchIt = vi.fn(async () => ({ Towns: () => <p>the towns</p> })).mockImplementationOnce(noLine)
  const Towns = spare('towns', fetchIt, 'Towns')
  const page = renderToReadableStream(<Suspense><Towns /></Suspense>).then((stream) => stream.allReady.then(() => new Response(stream).text()))
  await vi.advanceTimersByTimeAsync(1_100)
  expect(await page).toContain('the towns')
})

/** Whoever adds a part that is fetched by itself has to say what it is. */
it('has the page reload for the lobby, the table and the cards alone', () => {
  const files = import.meta.glob<string>(['./**/*.{ts,tsx}', '!./**/*.test.*'], { query: '?raw', import: 'default', eager: true })
  const sources = Object.values(files).join('\n')
  const needed = [...sources.matchAll(/, '(\w+)', \{ needed: true \}\)/g)].map(([, name]) => name).sort()
  expect(needed).toEqual(['Cards', 'Hud', 'Lobby', 'PrivacyPage'])
  expect(sources).not.toContain('vite:preloadError')
})
