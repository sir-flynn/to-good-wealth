import { afterEach, expect, it, vi } from 'vitest'
import { Governor } from '../../settings/governor'
import { RenderScale } from '../../settings/renderScale'
import { holdJudgement, measured, tellJudges, whenJudgedAgain } from './FrameTimes'

const SLOW = 90
let stops: (() => void)[] = []
afterEach(() => {
  for (const stop of stops) stop()
  stops = []
})

/** Both judges, as AutoQuality and LowResolution keep them. */
function judges() {
  const [governor, scale] = [new Governor('high', 'high'), new RenderScale()]
  stops.push(whenJudgedAgain(() => governor.pause()), whenJudgedAgain(() => scale.pause()))
  const changes: string[] = []
  const draw = (seconds: number, ms: number) => {
    for (let at = 0; at < seconds * 1000; at += ms) {
      tellJudges(ms)
      if (!measured.ms) continue
      if (governor.frame(measured.ms)) changes.push('level')
      if (scale.frame(measured.ms)) changes.push('resolution')
    }
  }
  return { draw, changes }
}

it('lets a heavy journey pass without a word to either judge', () => {
  const { draw, changes } = judges()
  draw(10, 16)
  const release = holdJudgement()
  draw(20, SLOW)
  expect(changes).toEqual([])
  release()
  draw(30, 16)
  expect(changes).toEqual([])
})

it('would have changed both without the hold, and does again once it is released', () => {
  const { draw, changes } = judges()
  const release = holdJudgement()
  draw(10, SLOW)
  release()
  draw(10, SLOW)
  expect(new Set(changes)).toEqual(new Set(['level', 'resolution']))
})

it('begins afresh, so that slow pictures from before a hold are not added to those after it', () => {
  const { draw, changes } = judges()
  draw(3.9, 45) // nearly a whole slow window
  holdJudgement()()
  draw(0.5, 45)
  expect(changes).toEqual([])
})

it('goes on until the last of several holds is released, and counts each only once', () => {
  const again = vi.fn()
  stops.push(whenJudgedAgain(again))
  const [preparing, flying] = [holdJudgement(), holdJudgement()]
  preparing()
  preparing()
  tellJudges(30)
  expect([measured.ms, again.mock.calls.length]).toEqual([0, 0])
  flying()
  tellJudges(30)
  expect([measured.ms, again.mock.calls.length]).toEqual([30, 1])
})

it('takes effect on the picture being drawn', () => {
  tellJudges(30)
  const release = holdJudgement()
  expect(measured.ms).toBe(0)
  release()
})

// These need a canvas, so this reads them instead.
const SOURCES = import.meta.glob<string>(['./Pace.tsx', '../../settings/{AutoQuality,LowResolution}.tsx'], { query: '?raw', import: 'default', eager: true })

it('is what the canvas and both judges go by', () => {
  expect(SOURCES['./Pace.tsx']).toContain('tellJudges(drawing.measured)')
  expect(SOURCES['../../settings/AutoQuality.tsx']).toMatch(/if \(!measured\.ms\) return/)
  expect(SOURCES['../../settings/LowResolution.tsx']).toMatch(/if \(measured\.ms && /)
  for (const judge of ['AutoQuality', 'LowResolution']) expect(SOURCES[`../../settings/${judge}.tsx`]).toContain('whenJudgedAgain(')
})
