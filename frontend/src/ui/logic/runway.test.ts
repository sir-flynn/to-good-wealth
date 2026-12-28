import { expect, test } from 'vitest'
import { runwayNow, runwayOf, runwayThen } from './runway'
import { player } from './testState'

const losing = (cash: number, cashflow = -240, pension = 0) => player({ cash, finances: { passive: 0, income: 0, expenses: 0, cashflow, pension } })

test('says how many paydays savings last for somebody losing money', () => {
  expect(runwayOf(losing(800))).toEqual({ loss: 240, paydays: 3 })
  expect(runwayOf(losing(720))).toEqual({ loss: 240, paydays: 3 })
  expect(runwayNow(runwayOf(losing(300))!)).toBe('You lose £240 a month. Your savings last 1 payday.')
  expect(runwayNow(runwayOf(losing(200))!)).toBe('You lose £240 a month. Your savings do not cover the next payday.')
})

test('counts a loan and what it buys', () => {
  expect(runwayThen(runwayOf(losing(800, 60), { cash: -80, monthly: -300 })!)).toBe('You would lose £240 a month. Your savings would last 3 paydays.')
  expect(runwayThen(runwayOf(losing(800, 0), { cash: -800, monthly: -300 })!)).toMatch(/would not cover one payday/)
})

test('has nothing to say to anybody who breaks even, stops paying into a pension or has left The Grind', () => {
  expect(runwayOf(losing(800, 0))).toBeNull()
  expect(runwayOf(losing(800, 50, 100), { monthly: -150 })).toBeNull()
  expect(runwayOf({ ...losing(800), ring: 'outer' })).toBeNull()
})
