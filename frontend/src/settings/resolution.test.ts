import { describe, expect, it } from 'vitest'
import { compact } from './compact'
import { PRESETS } from './quality'
import { canvasRatio, oversampling, samplesFor } from './resolution'

const LARGEST = 16384
const drawn = (width: number, height: number, screenRatio = 1) => {
  const canvas = canvasRatio(PRESETS.ultra, width, height, screenRatio)
  return { canvas, scene: canvas * oversampling(PRESETS.ultra, width, height, canvas, LARGEST) }
}

describe('the resolution of Ultra', () => {
  it('draws a laptop twice over along each side', () => expect(drawn(1440, 900)).toEqual({ canvas: 1, scene: 2 }))
  it('draws more than three pixels for each one of an ordinary screen', () => expect(drawn(1920, 1080).scene).toBeCloseTo(1.81))
  it('draws nearly twice as many pixels as there are at 1440p', () => expect(drawn(2560, 1440).scene).toBeCloseTo(1.36))
  it('keeps to the budget on a dense screen', () => expect(drawn(1728, 1117, 2).scene).toBeCloseTo(2, 1))
  it('never draws less than the levels below it', () => {
    for (const [width, height] of [[3840, 2160], [5120, 2880], [7680, 4320]]) expect(drawn(width, height)).toEqual({ canvas: 1, scene: 1 })
  })
  it('never smooths the edges less than the levels below it', () => {
    for (const [width, height] of [[1920, 1080], [3840, 2160], [5120, 2880], [7680, 4320]])
      expect(samplesFor(width, height, PRESETS.ultra.samples)).toBeGreaterThanOrEqual(PRESETS.high.samples)
  })
  it('does not waste work on a phone', () => expect(drawn(390, 844, 3)).toEqual({ canvas: 3, scene: 3 }))
  it('stays within what the graphics card can hold', () => expect(oversampling(PRESETS.ultra, 3000, 300, 1, 4096)).toBeCloseTo(4096 / 3000))
})

it('asks less of a phone, which has little memory to give', () => {
  const small = compact(PRESETS.ultra)
  const canvas = canvasRatio(small, 390, 844, 3)
  expect(canvas * oversampling(small, 390, 844, canvas, LARGEST)).toBe(2)
  expect(small).toMatchObject({ samples: 4, shadows: 2048, surface: PRESETS.ultra.surface, lighting: PRESETS.ultra.lighting })
})

it('leaves the other levels at the resolution of the screen', () => {
  expect(canvasRatio(PRESETS.high, 5120, 2880, 2)).toBe(1.5)
  expect(oversampling(PRESETS.high, 800, 600, 1, LARGEST)).toBe(1)
})

it('spends samples while there is memory for them', () => {
  expect(samplesFor(1920, 1080, 8)).toBe(8)
  expect(samplesFor(1920, 1080, 4)).toBe(4)
  expect(samplesFor(3840, 2160, 8)).toBe(4)
  expect(samplesFor(7680, 4320, 2)).toBe(2)
})
