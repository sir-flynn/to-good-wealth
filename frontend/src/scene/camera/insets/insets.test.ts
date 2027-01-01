import { afterEach, expect, it } from 'vitest'
import { coveredIn, useBoard } from '../../store'
import type { Insets } from '../framing'
import { insetsFor, type Screen, tooThinForLabels } from '.'

const table: Insets = { top: 92, right: 496, bottom: 234, left: 0 }

afterEach(() => useBoard.setState({ cover: null, covered: null }))

it('goes by every edge that a table covers, once it says so', () => {
  for (const layout of ['laptop', 'portrait', 'landscape'] as const) expect(insetsFor('game', layout, 1366, 768, false, table)).toBe(table)
})

it.each<Screen>(['welcome', 'lobby', 'over'])('asks no table on the %s screen', (screen) => {
  expect(insetsFor(screen, 'laptop', 1366, 768, false, table)).toEqual(insetsFor(screen, 'laptop', 1366, 768, false))
})

it('has the edges of a table come before the one number', () => {
  useBoard.setState({ covered: 320 })
  expect(coveredIn(useBoard.getState())).toBe(320)
  useBoard.setState({ cover: table })
  expect(coveredIn(useBoard.getState())).toBe(table)
})

it('finds an upright phone as thin by either', () => {
  for (const bottom of [700, 740]) expect(tooThinForLabels(390, 844, { ...table, bottom })).toBe(tooThinForLabels(390, 844, bottom))
  expect(tooThinForLabels(390, 844, 740)).toBe(true)
})
