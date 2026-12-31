import { expect, it } from 'vitest'
import type { Destination } from '../../world'
import { inOrder, likely } from './order'

const places = ['The barn', '882 Hill', 'A camp', '001 Desert'].map((name, i): Destination => ({ id: `place-${i}`, name, where: '', told: '', credits: [], extracts: [] }))

it('puts the dream of whoever looks first, and the rest by name', () => {
  expect(inOrder(places, 'place-0').map(({ name }) => name)).toEqual(['The barn', '001 Desert', '882 Hill', 'A camp'])
  expect(inOrder(places, 'nowhere').map(({ name }) => name)).toEqual(['001 Desert', '882 Hill', 'A camp', 'The barn'])
})

it('fetches nothing ahead of time that may not be wanted', () => {
  expect(likely(places, 'place-2')).toBe('place-2')
  expect(likely(places, 'nowhere')).toBeUndefined()
  expect(likely(places.slice(0, 1), undefined)).toBe('place-0')
  expect(likely([], 'place-2')).toBeUndefined()
})
