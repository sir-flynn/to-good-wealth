import { expect, it } from 'vitest'
import { RINGS } from '../layout'
import { legDuration, legPose, pathPose, planRoute, turnTowards, type Motion } from './travel'

const MOTIONS: Motion[] = ['drive', 'glide', 'fly', 'hop']

it('walks forwards, past the start of the ring', () => {
  expect(planRoute({ ring: 'inner', pos: 22 }, { ring: 'inner', pos: 3 })).toEqual([{ kind: 'walk', ring: 'inner', from: 22, steps: 5 }])
})

it('stays put when nothing moved or a new game starts', () => {
  expect(planRoute({ ring: 'outer', pos: 4 }, { ring: 'outer', pos: 4 })).toEqual([])
  expect(planRoute({ ring: 'outer', pos: 4 }, { ring: 'inner', pos: 0 })).toEqual([])
})

it('crosses to the outer ring before walking on', () => {
  const route = planRoute({ ring: 'inner', pos: 9 }, { ring: 'outer', pos: 7 })
  expect(route.map(l => l.kind)).toEqual(['cross', 'walk'])
})

it('takes 250 ms a step and never more than two seconds', () => {
  expect(legDuration({ kind: 'walk', ring: 'inner', from: 0, steps: 4 })).toBe(1000)
  expect(legDuration({ kind: 'walk', ring: 'outer', from: 0, steps: 18 })).toBe(2000)
})

it.each(MOTIONS)('starts and ends a %s journey resting on its spaces', motion => {
  const leg = { kind: 'walk', ring: 'outer', from: 30, steps: 6 } as const
  for (const [t, s] of [[0, 30], [1, 36]]) {
    const pose = legPose(leg, t, motion)
    const rest = pathPose('outer', s)
    expect(pose.x).toBeCloseTo(rest.x)
    expect(pose.y).toBeCloseTo(RINGS.outer.top)
    expect(pose.z).toBeCloseTo(rest.z)
  }
})

it.each(MOTIONS)('never jumps during a %s journey', motion => {
  const leg = { kind: 'walk', ring: 'inner', from: 2, steps: 8 } as const
  let last = legPose(leg, 0, motion)
  for (let i = 1; i <= 240; i++) {
    const next = legPose(leg, i / 240, motion)
    expect(Math.hypot(next.x - last.x, next.y - last.y, next.z - last.z)).toBeLessThan(0.15)
    last = next
  }
})

it('turns the short way round', () => {
  expect(turnTowards(3, -3, 0.5)).toBeCloseTo(Math.PI)
})
