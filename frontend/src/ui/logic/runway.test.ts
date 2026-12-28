import { expect, test } from 'vitest'
import { runningOut, runwayNow, runwayOf, runwayThen } from './runway'
import { player } from './testState'

const losing = (cash: number, cashflow = -240, pension = 0) => player({ cash, finances: { passive: 0, income: 0, expenses: 0, cashflow, pension } })

test('says how many paydays savings last for somebody losing money', () => {
  expect(runwayOf(losing(800))).toEqual({ loss: 240, paydays: 3 })
  expect(runwayOf(losing(720))).toEqual({ loss: 240, paydays: 3 })
  expect(runwayNow(runwayOf(losing(300))!)).toBe('You lose £240 a month. Your savings last 1 payday.')
  expect(runwayNow(runwayOf(losing(200))!)).toBe('You lose £240 a month. Your savings do not cover the next payday.')
})

test('leaves how long they last to the price while there is one to decide on', () => {
  expect(runwayNow(runwayOf(losing(8160))!, true)).toBe('You lose £240 a month.')
  expect(runwayNow(runwayOf(losing(200))!, true)).toMatch(/do not cover the next payday/)
})

test('says what comes when they run out: a fresh start, or a loan nobody chose first', () => {
  expect(runningOut({ loss: 240, paydays: 3 })).toMatch(/^With the last of those paydays, you get a fresh start: .*lose up to 150 from your credit score\. Any bill brings it sooner\.$/)
  expect(runningOut({ loss: 240, paydays: 0 })).toMatch(/^First the bank makes you borrow the rest\. .*takes 40 off your credit score\. .*fresh start/)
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
