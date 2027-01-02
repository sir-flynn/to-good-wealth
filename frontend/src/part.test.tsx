import { type FC, Suspense } from 'react'
import { renderToStaticMarkup, renderToString } from 'react-dom/server'
import { afterEach, expect, it, vi } from 'vitest'
import { partOf } from './part'

const { mendPage } = vi.hoisted(() => ({ mendPage: vi.fn(async () => {}) }))
vi.mock('./newRelease', () => ({ mendPage }))
afterEach(() => mendPage.mockClear())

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

it.each([true, false])('has the page mended only for what nobody can play without, and only once it is wanted: %s', async (needed) => {
  const Part = partOf((): Promise<{ Lobby: () => null }> => Promise.reject(new Error('no line')), 'Lobby', { needed })
  const settled = () => new Promise((done) => setTimeout(done, 5))
  Part.fetch()
  await settled()
  expect(mendPage).not.toHaveBeenCalled()
  draw(Part)
  await settled()
  expect(mendPage).toHaveBeenCalledTimes(needed ? 1 : 0)
})
