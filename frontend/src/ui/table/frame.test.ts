import { afterEach, expect, it, vi } from 'vitest'
import { noteFrame, wantsTable } from './frame'

const keep = (kept: Record<string, string>) => vi.stubGlobal('localStorage', { getItem: (key: string) => kept[key] ?? null, setItem: (key: string, value: string) => { kept[key] = value }, removeItem: (key: string) => { delete kept[key] } })
afterEach(() => vi.unstubAllGlobals())

it('has the table only for who asked for it, and keeps that until they ask for the old frame', () => {
  keep({})
  noteFrame('')
  expect(wantsTable()).toBe(false)
  noteFrame('?frame=table')
  noteFrame('?code=ABCDE')
  expect(wantsTable()).toBe(true)
  noteFrame('?frame=old')
  expect(wantsTable()).toBe(false)
})

it('has the old frame where a browser keeps nothing', () => {
  vi.stubGlobal('localStorage', undefined)
  expect(() => noteFrame('?frame=table')).not.toThrow()
  expect(wantsTable()).toBe(false)
})
