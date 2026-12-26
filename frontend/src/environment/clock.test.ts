import { describe, expect, it } from 'vitest'
import { DAY_MS, dayAt, DUSK_T, environmentAt, timeOfDay, type DayPhase } from './clock'
import { flashAt } from './lightning'
import { SPELL_MS, weatherAt } from './weather'

const SEED = 'LAKE'
const STEP = 50

describe('environmentAt', () => {
  it('is the same for everyone in a room', () => {
    expect(environmentAt(1_766_000_123_456, SEED)).toEqual(environmentAt(1_766_000_123_456, SEED))
    expect(timeOfDay(0, 'ONE')).not.toBe(timeOfDay(0, 'TWO'))
  })

  it('repeats every ninety seconds', () => {
    expect(timeOfDay(5_000 + DAY_MS, SEED)).toBeCloseTo(timeOfDay(5_000, SEED), 9)
  })

  it('never jumps, across day wraps and weather changes', () => {
    for (let now = 0; now < DAY_MS * 60; now += STEP) {
      const a = environmentAt(now, SEED)
      const b = environmentAt(now + STEP, SEED)
      const moves = [...a.sunDir.map((v, i) => v - b.sunDir[i]), a.lamps - b.lamps, a.wind - b.wind]
      if (a.weather === b.weather) moves.push(a.intensity - b.intensity)
      else expect(Math.max(a.intensity, b.intensity)).toBeLessThan(0.001)
      expect(Math.max(...moves.map(Math.abs))).toBeLessThan(0.02)
    }
  }, 30_000) // over a hundred thousand moments, which a busy computer takes a while over

  it('gives dusk the longest share of the day', () => {
    const share: Record<DayPhase, number> = { dawn: 0, day: 0, dusk: 0, night: 0 }
    for (let i = 0; i < 1000; i++) share[dayAt(i / 1000).phase]++
    const others = Math.max(share.dawn, share.day, share.night)
    expect(share.dusk).toBeGreaterThan(others)
    expect(share.dawn).toBeGreaterThan(0)
  })

  it('lights the lamps at dusk and rests them by day', () => {
    expect(dayAt(DUSK_T)).toMatchObject({ phase: 'dusk', lamps: 1 })
    expect(dayAt(0.3).lamps).toBe(0)
    expect(dayAt(DUSK_T).sunDir[1]).toBeLessThan(0)
    expect(dayAt(0.3).sunDir[1]).toBeGreaterThan(0.5)
  })
})

describe('weatherAt', () => {
  it('visits every weather, with storms rare', () => {
    const count: Record<string, number> = {}
    const spells = 20_000
    for (let i = 0; i < spells; i++) {
      const { weather } = weatherAt(i * SPELL_MS, SEED)
      count[weather] = (count[weather] ?? 0) + 1
    }
    expect(Object.keys(count).sort()).toEqual(['breeze', 'clear', 'haze', 'rain', 'storm'])
    expect(count.storm / spells).toBeGreaterThan(0.01)
    expect(count.storm / spells).toBeLessThan(0.05)
  })
})

describe('flashAt', () => {
  const storm = { ...environmentAt(0, SEED), weather: 'storm' as const, intensity: 1 }

  it('stays dark outside storms', () => {
    expect(flashAt(1234, SEED, { ...storm, weather: 'rain' }).strength).toBe(0)
  })

  it('swells gently and never strobes', () => {
    const peaks: number[] = []
    const at = (now: number) => flashAt(now, SEED, storm).strength
    for (let now = 0; now < 600_000; now += 20) {
      expect(Math.abs(at(now + 20) - at(now))).toBeLessThan(0.15)
      if (at(now) > 0.5 && at(now - 20) <= 0.5) peaks.push(now)
    }
    expect(peaks.length).toBeGreaterThan(10)
    for (let i = 1; i < peaks.length; i++) expect(peaks[i] - peaks[i - 1]).toBeGreaterThan(4_000)
  })
})
