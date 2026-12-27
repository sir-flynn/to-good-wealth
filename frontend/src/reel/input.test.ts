import { expect, it } from 'vitest'
import { environmentAt, timeOfDay } from '../environment/clock'
import { wayOut } from './address'
import { codeFor } from './sky'
import { readSwipe, readTap } from './useGestures'
import { meaningOf } from './useKeys'

const at = (x: number, y = 400) => ({ x, y })

it.each([
  ['a swipe to the left', at(100), at(20), 'next'],
  ['a swipe to the right', at(300), at(380), 'back'],
  ['a swipe upwards', at(60, 600), at(66, 400), 'next'],
  ['a tap', at(300), at(302), null],
])('reads %s', (_, from, to, meaning) => {
  expect(readSwipe(from, to)).toBe(meaning)
})

it('takes a tap on the left for back and any other for next', () => {
  expect(readTap(at(60), 390)).toBe('back')
  expect(readTap(at(300), 390)).toBe('next')
})

it('leaves the space bar to a button that has the focus', () => {
  expect(meaningOf(' ', false)).toBe('pause')
  expect(meaningOf(' ', true)).toBeNull()
  expect(meaningOf('ArrowRight', true)).toBe('next')
  expect(meaningOf('Escape', true)).toBe('close')
  expect(meaningOf('Tab', false)).toBeNull()
})

it('leads to the invitation first, then to a seat already held', () => {
  expect(wayOut('K7QMR', true)).toBe('Join game K7QMR')
  expect(wayOut('', true)).toBe('Carry on to the game')
  expect(wayOut('', false)).toBe('Create a game')
})

it.each([0.42, 0.68])('finds fair weather at %s of the day, whatever the clock says', (time) => {
  for (let now = 1_790_000_000_000; now < 1_790_000_900_000; now += 97_000) {
    const code = codeFor(time, now)
    expect(Math.abs(timeOfDay(now, code) - time)).toBeLessThan(0.011)
    expect(['clear', 'breeze']).toContain(environmentAt(now, code).weather)
  }
})
