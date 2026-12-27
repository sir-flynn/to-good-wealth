import { describe, expect, it } from 'vitest'
import { dayAt, DUSK_T, type EnvironmentMoment } from '../clock'
import { createLook, sampleLook } from '../look'
import { type Balance, temper } from './temper'

const balanceAt = (t: number, weather: Partial<EnvironmentMoment> = {}): Balance => {
  const look = createLook()
  sampleLook({ ...dayAt(t), weather: 'clear', intensity: 1, wind: 0.1, ...weather }, look)
  return temper(look, { key: 0, fill: 0, ambient: 0, exposure: 0, across: 0 })
}

describe('temper', () => {
  it('opens the eye at night and closes it at noon, gently', () => {
    const [noon, dusk, night] = [0.29, DUSK_T, 0.9].map((t) => balanceAt(t).exposure)
    expect(noon).toBeLessThan(dusk)
    expect(dusk).toBeLessThan(night)
    expect(night / noon).toBeLessThan(1.6)
  })

  it('never jumps from one moment to the next', () => {
    for (let i = 0; i < 1000; i++) expect(Math.abs(balanceAt(i / 1000).exposure - balanceAt(((i + 1) % 1000) / 1000).exposure)).toBeLessThan(0.02)
  })

  it('keeps enough light on the board for its icons, whatever the weather', () => {
    for (const weather of ['clear', 'haze', 'rain', 'storm'] as const)
      for (let t = 0; t < 1; t += 0.02) {
        const { key, exposure } = balanceAt(t, { weather })
        expect(key * exposure).toBeGreaterThan(1.4)
      }
  })

  it('blurs shadows under cloud', () => {
    expect(balanceAt(DUSK_T, { weather: 'storm' }).across).toBeGreaterThan(2 * balanceAt(DUSK_T).across)
  })
})
