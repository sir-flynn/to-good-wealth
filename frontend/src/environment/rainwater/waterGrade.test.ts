import { expect, it } from 'vitest'
import { setWaterGrade } from './waterGrade'
import { waterUniforms } from './waterUniforms'

it('digs the hollows once, and only for a level that draws puddles', () => {
  const { uHollows } = waterUniforms
  const level = uHollows.value
  setWaterGrade('plain')
  expect(uHollows.value).toBe(level)
  setWaterGrade('fine')
  const dug = uHollows.value
  expect(dug.image.width).toBeGreaterThan(1)
  setWaterGrade('plain')
  setWaterGrade('finest')
  expect(uHollows.value).toBe(dug)
})
