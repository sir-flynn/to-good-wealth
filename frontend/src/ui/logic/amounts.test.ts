import { expect, it } from 'vitest'
import { boxText, settle, typed } from './amounts'

/** Each step of typing: what the box shows, and the amount that the button beside it names. */
const type = (steps: string[], unit: number, max: number) => steps.map((step) => {
  const draft = typed(step)
  const value = settle(draft, unit, max)
  return [boxText(draft, value, unit, max), value]
})

it('lets the 1 be cleared to type 600', () => {
  expect(type(['', '6', '60', '600'], 1, 900)).toEqual([['', 1], ['6', 6], ['60', 60], ['600', 600]])
})

it('lets a loan be typed a digit at a time', () => {
  expect(type(['5', '50', '500', '5000'], 1000, 8000)).toEqual([['5', 1000], ['50', 1000], ['500', 1000], ['5000', 5000]])
})

it('keeps the amount on its grid and within reach, whatever is in the box', () => {
  expect(type(['5,400', '99999', '-3', 'abc'], 1000, 8000).map(([, value]) => value)).toEqual([5000, 8000, 1000, 1000])
  expect(settle('9'.repeat(400), 1, 250)).toBe(250)
})

it('shows the amount again once typing is over, or something else has changed it', () => {
  expect(boxText(null, 5000, 1000, 8000)).toBe('5,000')
  expect(boxText('5400', 3000, 1000, 3000)).toBe('5400') // still means all of it
  expect(boxText('600', 40, 1, 900)).toBe('40')
})
