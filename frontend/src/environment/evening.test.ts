import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useSettings } from '../settings/store'
import { CLEAR_WIND, DAY_MS, dayAt, DUSK_T, environmentAt, type EnvironmentMoment, towardsDusk } from './clock'
import { createLook, sampleLook } from './look'
import { groundWaterAt } from './rainwater/groundWater'
import { evening, getEnvironment, getGroundWater } from './useEnvironment'

const lookOf = (moment: EnvironmentMoment) => {
  const look = createLook()
  sampleLook(moment, look)
  return look
}
const STORM: EnvironmentMoment = { ...dayAt(0.3), weather: 'storm', intensity: 1, wind: 0.9, lamps: 0.8 }

describe('towardsDusk', () => {
  it('leaves the table\'s own hour alone at 0', () => {
    expect(towardsDusk(STORM, 0)).toBe(STORM)
  })

  it.each([0.02, 0.3, 0.6, 0.9])('is clear dusk at 1, setting out from %f of the day in a storm', t => {
    const moment = towardsDusk({ ...STORM, ...dayAt(t) }, 1)
    expect(moment).toMatchObject({ phase: 'dusk', weather: 'clear', lamps: 1, wind: CLEAR_WIND })
    expect(lookOf(moment)).toEqual(lookOf({ ...dayAt(DUSK_T), weather: 'clear', intensity: 1, wind: CLEAR_WIND }))
  })

  it('never jumps on the way, from any hour and weather', () => {
    for (let now = 0; now < DAY_MS * 12; now += 19_000) {
      const from = environmentAt(now, 'LAKE')
      let before = from
      let look = lookOf(from)
      for (let step = 1; step <= 200; step++) {
        const moment = towardsDusk(from, step / 200)
        const moves = [...moment.sunDir.map((v, i) => v - before.sunDir[i]), moment.lamps - before.lamps, moment.wind - before.wind, moment.intensity - before.intensity]
        if (step === 200) moves.pop() // clear weather looks the same however much there is of it
        expect(Math.max(...moves.map(Math.abs))).toBeLessThan(0.03)
        const next = lookOf(moment)
        expect(Math.max(...(['cloud', 'overcast', 'mist', 'rain', 'keyPower', 'glowAmount'] as const).map(name => Math.abs(next[name] - look[name])))).toBeLessThan(0.08)
        look = next
        before = moment
      }
    }
  })
})

describe('the evening', () => {
  beforeEach(() => { vi.useFakeTimers({ now: 1_766_000_000_000 }) })
  afterEach(() => {
    evening.share = 0
    vi.useRealTimers()
  })

  it('is nobody\'s until a journey sets it', () => {
    expect(evening.share).toBe(0)
    expect(useSettings.getState()).toMatchObject({ sky: 'cycle', weather: true })
    expect(getEnvironment()).toEqual(environmentAt(Date.now(), 'terrace'))
  })

  it('changes the sky in the very next picture, and gives the hour back', () => {
    const before = getEnvironment()
    evening.share = 1
    expect(getEnvironment().t).toBeCloseTo(DUSK_T, 9)
    evening.share = 0
    expect(getEnvironment()).toEqual(before)
  })

  it('dries the table along with the sky, and gives the puddles back', () => {
    while (groundWaterAt(Date.now(), 'terrace').depth < 0.3) vi.advanceTimersByTime(1000)
    const wet = groundWaterAt(Date.now(), 'terrace')
    expect(getGroundWater()).toEqual(wet)
    evening.share = 0.5
    expect(getGroundWater()).toEqual({ film: wet.film / 2, depth: wet.depth / 2 })
    evening.share = 1
    expect(getGroundWater()).toEqual({ film: 0, depth: 0 })
    evening.share = 0
    expect(getGroundWater()).toEqual(wet)
  })
})
