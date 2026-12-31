import { expect, it } from 'vitest'
import { busyness } from './quiet.mjs'

const core = (user, idle) => ({ times: { user, nice: 0, sys: 0, irq: 0, idle } })

it('says how busy all the cores together were since the last time it was asked', () => {
  const readings = [[core(0, 0), core(0, 0)], [core(50, 50), core(100, 0)], [core(50, 150), core(100, 100)]]
  const load = busyness(() => readings.shift())
  expect(load()).toBe(0.75)
  expect(load()).toBe(0)
})
