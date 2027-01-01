import { Color } from 'three'
import { expect, it } from 'vitest'
import { DUSK_T } from '../../environment/clock'
import { day, dayShare, setDay } from './daylight'

const sky = { key: new Color('#fff3e4'), overcast: 0 }

it('is nothing at all from dusk until dawn, whatever the weather', () => {
  for (let t = DUSK_T - 0.04; t <= 1.05; t += 0.01) for (const overcast of [0, 1]) {
    setDay(t % 1, { ...sky, overcast })
    expect([...day.sky.value.toArray(), ...day.sun.value.toArray()], String(t)).toEqual([0, 0, 0, 0, 0, 0])
  }
})

it('comes and goes without a jump', () => {
  for (let t = 0; t < 1; t += 0.001) expect(Math.abs(dayShare((t + 0.001) % 1) - dayShare(t))).toBeLessThan(0.015)
  expect(dayShare(0.3)).toBe(1)
})

it('has the sun in the skylights around noon only, and not through cloud', () => {
  const sunAt = (t: number, overcast = 0) => { setDay(t, { ...sky, overcast }); return day.sun.value.r }
  expect(sunAt(0.29)).toBeGreaterThan(0.9)
  expect([sunAt(0.15), sunAt(0.45), sunAt(0.29, 1)]).toEqual([0, 0, 0])
})
