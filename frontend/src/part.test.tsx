import { type FC, Suspense } from 'react'
import { renderToStaticMarkup, renderToString } from 'react-dom/server'
import { afterEach, expect, it, vi } from 'vitest'
import { mendMissingParts } from './newRelease'
import { partOf } from './part'

afterEach(() => vi.unstubAllGlobals())

const draw = (Part: FC) => renderToString(<Suspense fallback="a gap"><Part /></Suspense>)

it('is drawn at once when it was fetched before, and else leaves a gap until it is there', async () => {
  const fetchIt = vi.fn(async () => ({ Lobby: () => <p>the lobby</p> }))
  const Part = partOf(fetchIt, 'Lobby')
  expect(fetchIt).not.toHaveBeenCalled()
  expect(draw(Part)).toContain('a gap')
  Part.fetch()
  await Promise.resolve().then(() => {}).then(() => {})
  expect(renderToStaticMarkup(<Part />)).toBe('<p>the lobby</p>')
})

it('may fail beforehand without a word, and is asked for again', async () => {
  const fetchIt = vi.fn<() => Promise<{ Lobby: () => null }>>().mockRejectedValueOnce(new Error('no line')).mockResolvedValue({ Lobby: () => null })
  const Part = partOf(fetchIt, 'Lobby')
  Part.fetch()
  await new Promise((done) => setTimeout(done))
  Part.fetch()
  await new Promise((done) => setTimeout(done))
  expect(fetchIt).toHaveBeenCalledTimes(2)
  expect(draw(Part)).not.toContain('a gap')
})

it('has the page mended only when it fails once it is wanted', async () => {
  const ask = vi.fn(async () => new Response('', { status: 502 })) // the first thing that mending does
  vi.stubGlobal('window', new EventTarget())
  vi.stubGlobal('document', { querySelector: () => null })
  vi.stubGlobal('location', { pathname: '/' })
  vi.stubGlobal('fetch', ask)
  mendMissingParts()
  /** As Vite has it: the event, and then the same error for whoever asked. */
  const Part = partOf((): Promise<{ Lobby: () => null }> => Promise.resolve().then(() => {
    const payload = new Error('no line')
    window.dispatchEvent(Object.assign(new Event('vite:preloadError'), { payload }))
    throw payload
  }), 'Lobby')
  const settled = () => new Promise((done) => setTimeout(done, 5))
  Part.fetch()
  await settled()
  expect(ask).not.toHaveBeenCalled()
  draw(Part)
  await settled()
  expect(ask).toHaveBeenCalledTimes(1)
})
