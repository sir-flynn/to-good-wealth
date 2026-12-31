import { expect, it } from 'vitest'
import { pacing } from './pacing'
import { Schedule, TURN_S, WAY_S } from './schedule'

const STEP = 1 / 60
function run(schedule: Schedule, seconds: number, ready = true) {
  for (let t = 0; t < seconds; t += STEP) schedule.step(STEP, ready)
}
function arrived() {
  const schedule = new Schedule(0)
  run(schedule, TURN_S + WAY_S + 0.2)
  return schedule
}

it('sets off and arrives gently, and goes steadily in between', () => {
  const speeds = Array.from({ length: 100 }, (_, i) => (pacing((i + 1) / 100) - pacing(i / 100)) * 100)
  expect(Math.min(...speeds)).toBeGreaterThan(0)
  expect(speeds[0]).toBeLessThan(0.1)
  expect(speeds[99]).toBeLessThan(0.1)
  expect(speeds.slice(15, 80).every(speed => Math.abs(speed - speeds[50]) < 1e-6)).toBe(true)
  expect([pacing(-1), pacing(0), pacing(1), pacing(2)]).toEqual([0, 0, 1, 1])
})

it('turns the globe, brings the evening and hides the pins before it leaves', () => {
  const schedule = new Schedule(0)
  run(schedule, TURN_S / 2)
  expect(schedule.stage).toBe('turning')
  expect(schedule.evening).toBeGreaterThan(0.2)
  expect(schedule.share).toBe(0)
  run(schedule, TURN_S / 2 + 0.1)
  expect([schedule.stage, schedule.turned, schedule.evening, schedule.pins]).toEqual(['out', 1, 1, 0])
})

it('waits at the board for as long as the place is not ready', () => {
  const schedule = new Schedule(1)
  run(schedule, 30, false)
  expect([schedule.stage, schedule.share]).toEqual(['turning', 0])
  schedule.step(STEP, true)
  expect(schedule.stage).toBe('out')
})

it('takes eight seconds, whichever way it goes, and stays until it is told', () => {
  const schedule = arrived()
  expect([schedule.stage, schedule.share]).toEqual(['there', 1])
  run(schedule, 60)
  expect(schedule.stage).toBe('there')
  schedule.goHome()
  run(schedule, WAY_S - 0.2)
  expect(schedule.stage).toBe('home')
  run(schedule, 0.4)
  expect([schedule.stage, schedule.share, schedule.evening, schedule.pins]).toEqual(['over', 0, 0, 1])
})

it('gives the table its own hour back only in the last two seconds', () => {
  const schedule = arrived()
  schedule.goHome()
  run(schedule, WAY_S - 2.1)
  expect(schedule.evening).toBe(1)
  run(schedule, 1.1)
  expect(schedule.evening).toBeCloseTo(0.5, 1)
})

it('is home in a second and a half when the table needs somebody', () => {
  const schedule = arrived()
  schedule.goHome(1.5)
  run(schedule, 1.55)
  expect(schedule.stage).toBe('over')
})

it('hurries when the table needs somebody who is on the way home already, without a jump', () => {
  const schedule = arrived()
  schedule.goHome()
  run(schedule, 2)
  const { share } = schedule
  schedule.goHome(1.5)
  schedule.step(STEP, true)
  expect(share - schedule.share).toBeGreaterThan(0)
  expect(share - schedule.share).toBeLessThan(0.03)
  schedule.goHome(1.5) // however often it is told
  run(schedule, 1)
  expect(schedule.stage).toBe('home')
  schedule.goHome(1.5)
  run(schedule, 0.55)
  expect([schedule.stage, schedule.evening, schedule.pins]).toEqual(['over', 0, 1])
})

it('is never slowed down by being called when it is nearly there', () => {
  const schedule = arrived()
  schedule.goHome()
  run(schedule, WAY_S - 0.5)
  schedule.goHome(1.5)
  run(schedule, 0.55)
  expect(schedule.stage).toBe('over')
})

it('turns round in the middle without a jump', () => {
  const schedule = new Schedule(0)
  run(schedule, TURN_S + WAY_S / 2)
  const { share } = schedule
  schedule.goHome()
  schedule.step(STEP, true)
  expect(Math.abs(schedule.share - share)).toBeLessThan(0.01)
  run(schedule, WAY_S * share + 0.1)
  expect(schedule.stage).toBe('over')
})

it('brings the hour and the pins back when somebody changes their mind before leaving', () => {
  const schedule = new Schedule(0)
  run(schedule, TURN_S / 2, false)
  const { evening, pins } = schedule
  schedule.goHome()
  schedule.step(STEP, false)
  expect(Math.abs(schedule.evening - evening)).toBeLessThan(0.05)
  expect(schedule.pins).toBeGreaterThanOrEqual(pins)
  run(schedule, 1.1, false)
  expect([schedule.stage, schedule.evening, schedule.pins]).toEqual(['over', 0, 1])
})

it('can be there at once, either way', () => {
  const schedule = new Schedule(0)
  schedule.arrive()
  expect(schedule.stage).toBe('turning')
  run(schedule, TURN_S + 1)
  schedule.arrive()
  expect([schedule.stage, schedule.share]).toEqual(['there', 1])
  schedule.goHome()
  schedule.step(STEP, true)
  schedule.arrive()
  expect([schedule.stage, schedule.share, schedule.evening, schedule.pins]).toEqual(['over', 0, 0, 1])
})
