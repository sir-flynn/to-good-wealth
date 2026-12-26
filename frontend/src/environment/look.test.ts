import { describe, expect, it } from 'vitest'
import { dayAt, DUSK_T, type EnvironmentMoment } from './clock'
import { createLook, sampleLook } from './look'

const lookAt = (t: number, weather: Partial<EnvironmentMoment> = {}) => {
  const look = createLook()
  sampleLook({ ...dayAt(t), weather: 'clear', intensity: 0, wind: 0.12, ...weather }, look)
  return look
}
const apart = (a: number[], b: number[]) => Math.max(...a.map((v, i) => Math.abs(v - b[i])))
const values = (t: number) => {
  const { horizon, zenith, key, keyFrom, keyPower, ambient } = lookAt(t)
  return [...horizon.toArray(), ...zenith.toArray(), ...key.toArray(), ...keyFrom.toArray(), keyPower, ambient]
}

describe('sampleLook', () => {
  it('blends smoothly all the way round, including the wrap', () => {
    for (let i = 0; i < 2000; i++) expect(apart(values(i / 2000), values(((i + 1) % 2000) / 2000))).toBeLessThan(0.03)
  })

  it('holds the approved picture at dusk', () => {
    const { horizon, key, keyPower } = lookAt(DUSK_T)
    expect([horizon.getHexString(), key.getHexString(), keyPower]).toEqual(['a26b97', 'e9b6d0', 3])
  })

  it('keeps the board lit at every moment and in every weather', () => {
    for (const weather of ['clear', 'haze', 'rain', 'storm'] as const)
      for (let t = 0; t < 1; t += 0.01) expect(lookAt(t, { weather, intensity: 1 }).keyPower).toBeGreaterThan(1.2)
  })
})
