import { expect, it } from 'vitest'
import type { Insets } from '../framing'
import { insetsFor, type Screen, tooThinForLabels } from '.'

const table: Insets = { top: 92, right: 496, bottom: 234, left: 0 }

it('goes by every edge that a table covers, once it says so', () => {
  for (const layout of ['laptop', 'portrait', 'landscape'] as const) expect(insetsFor('game', layout, 1366, 768, table)).toBe(table)
})

it.each<Screen>(['welcome', 'lobby', 'over'])('asks no table on the %s screen', (screen) => {
  expect(insetsFor(screen, 'laptop', 1366, 768, table)).toEqual(insetsFor(screen, 'laptop', 1366, 768))
})

it('finds an upright phone too thin for labels by what lies over its foot', () => {
  expect([700, 740].map((bottom) => tooThinForLabels(390, 844, { ...table, bottom }))).toEqual([false, true])
})
