import { expect, it } from 'vitest'
import { lostPlace } from './useKeepPlace'

it('steps in only when the control in use has gone and nothing else has the keyboard', () => {
  const body = {}
  expect(lostPlace({ isConnected: false }, body, body)).toBe(true)
  expect(lostPlace({ isConnected: true }, body, body)).toBe(false) // they clicked away from it
  expect(lostPlace({ isConnected: false }, {}, body)).toBe(false) // they are in a sheet
  expect(lostPlace(null, body, body)).toBe(false) // they were never here
})
