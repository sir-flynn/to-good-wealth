import { expect, it } from 'vitest'
import { fitting } from './Sum'

it('makes a sum smaller until it fits, and never too small to read', () => {
  expect(fitting(8, 220, 26)).toEqual({ fontSize: 26 })
  expect(fitting(12, 220, 26)).toEqual({ fontSize: 21 })
  expect(fitting(12, 108, 17)).toMatchObject({ fontSize: 15, fontFamily: 'var(--albert)' })
  expect(fitting(20, 60, 17).fontSize).toBe(14)
})
