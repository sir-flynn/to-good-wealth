import { expect, it } from 'vitest'
import type { DinnerStage } from './evening'
import { Journey } from './Journey'
import { AT, RESTS_AFTER_S, VEIL_S } from './plan'

const DELTA = 0.05
const wish = (stage: DinnerStage | null = null, more = {}) => ({ stage, skip: false, hurry: false, ...more })

/** Goes on for some seconds, and tells of each stage once. */
function run(journey: Journey, seconds: number, wishes = wish()) {
  const seen: DinnerStage[] = []
  let last = journey.step(DELTA, wishes)
  for (let at = DELTA; at < seconds && !last.over; at += DELTA) {
    if (seen.at(-1) !== last.stage) seen.push(last.stage)
    last = journey.step(DELTA, wishes)
  }
  if (seen.at(-1) !== last.stage) seen.push(last.stage)
  return { seen, last }
}

it('goes up, waits at the table for as long as they like, and comes home after the last look', () => {
  const journey = new Journey()
  expect(run(journey, 0.4).last.board).toBe(true)
  expect(run(journey, AT.table + 1)).toMatchObject({ seen: ['up', 'table'], last: { board: false, veil: 0, moving: true } })
  expect(run(journey, RESTS_AFTER_S + 10)).toMatchObject({ seen: ['table'], last: { moving: false } })
  expect(run(journey, 60, wish('after'))).toMatchObject({ seen: ['after', 'home'], last: { board: true, over: true } })
})

it('is at the table at once for somebody who skips, behind the veil alone', () => {
  const journey = new Journey()
  run(journey, 3)
  const before = journey.shot(0).eye[1]
  const { seen, last } = run(journey, VEIL_S + 0.1, wish('up', { skip: true }))
  expect(seen).toEqual(['up', 'table'])
  expect(last.veil).toBe(0)
  expect(journey.shot(0).eye[1]).toBeGreaterThan(before + 100)
  expect(run(journey, 2, wish('table', { skip: true })).last).toMatchObject({ stage: 'table', veil: 0 })
})

it.each([['on the way up', 4, 'up'], ['at the table', 20, 'table']] as const)('is home in a moment from %s', (_, seconds, stage) => {
  const journey = new Journey()
  run(journey, seconds)
  const { seen, last } = run(journey, VEIL_S + 0.2, wish(stage, { hurry: true }))
  expect(seen).toEqual(['home'])
  expect(last).toMatchObject({ over: true, board: true })
})

it('never jumps when they sit down in the middle of a breath', () => {
  const journey = new Journey()
  run(journey, AT.table + 20)
  let before = journey.shot(0).eye
  for (let i = 0; i < 100; i++) {
    journey.step(DELTA, wish('after'))
    const now = journey.shot(0).eye
    expect(Math.hypot(...now.map((value, k) => value - before[k]))).toBeLessThan(0.16)
    before = now
  }
})
