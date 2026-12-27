import { expect, test } from 'vitest'
import { tell, type Told } from './telling'

const game = (turnNo: number, code = 'ABCD') => ({ code, turnNo })
const told: Told = { code: 'ABCD', turnNo: 5 }

test('says it on one turn, however often the page is reloaded', () => {
  expect(tell(null, false, game(4))).toEqual({ show: false, told: null })
  expect(tell(null, true, game(5))).toEqual({ show: true, told })
  expect(tell(told, true, game(5))).toEqual({ show: true, told })
  expect(tell(told, true, game(6))).toEqual({ show: false, told })
})

test('says it again in another game', () => {
  expect(tell(told, true, game(6, 'WXYZ')).show).toBe(true)
})

test('says it again in a rematch, even on a later turn than last time', () => {
  const firstTurn = tell(told, false, game(1))
  expect(firstTurn).toEqual({ show: false, told: null })
  expect(tell(firstTurn.told, true, game(8)).show).toBe(true)
})
