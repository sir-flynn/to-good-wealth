import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Governor } from '../../settings/governor'
import type { Level } from '../../settings/levels'
import { RenderScale } from '../../settings/renderScale'
import { isMoving, keepMoving, whileMoving } from './leases'
import { Pacer } from './Pacer'

const SCREENS = [60, 75, 120, 144]

interface Run {
  hz: number
  seconds: number
  moving?: (at: number) => boolean
  /** Milliseconds the machine needs for the picture asked for at a given time. */
  cost?: (at: number) => number
  pacer?: Pacer
}

/** A screen that refreshes evenly, and a machine that misses the refreshes that come while it is still drawing. */
function run({ hz, seconds, moving = () => false, cost = () => 1, pacer = new Pacer() }: Run) {
  const drawn: { at: number; step: number; measured: number }[] = []
  let readyAt = 0
  for (let n = 1; (n * 1000) / hz <= seconds * 1000; n++) {
    const at = (n * 1000) / hz
    if (at < readyAt) continue
    const drawing = pacer.tick(at, moving(at))
    if (!drawing) continue
    drawn.push({ at, ...drawing })
    readyAt = at + cost(at)
  }
  return drawn
}

const rate = (drawn: { at: number }[], from: number, to: number) =>
  drawn.filter(({ at }) => at > from * 1000 && at <= to * 1000).length / (to - from)

/** What Auto makes of it. */
function govern(drawn: { measured: number }[], start: Level = 'medium', highest: Level = 'high') {
  const governor = new Governor(start, highest)
  return drawn.flatMap(({ measured }) => (measured ? governor.frame(measured) ?? [] : []))
}

describe('the pace', () => {
  it.each([[60, 60, 30], [75, 75, 25], [120, 60, 30], [144, 72, 28.8], [90, 45, 30]])(
    'on a %i Hz screen draws %f a second at full and %f at rest', (hz, full, rest) => {
      const drawn = run({ hz, seconds: 40, moving: at => at < 10_000 })
      expect(rate(drawn, 2, 10)).toBeCloseTo(full, 0)
      expect(rate(drawn, 12, 40)).toBeCloseTo(rest, 0)
    })

  it('draws half as often at rest while a far-off place is made ready, and as often as ever when something moves', () => {
    const count = (moving: boolean) => {
      const pacer = new Pacer()
      return Array.from({ length: 240 }, (_, n) => pacer.tick((n * 1000) / 60, moving, true)).filter(Boolean).length
    }
    expect(count(false)).toBeCloseTo(60, -1)
    expect(count(true)).toBe(240)
  })

  it.each(SCREENS)('shows every picture for equally long on a %i Hz screen, moving or at rest', hz => {
    for (const moving of [true, false]) {
      const steps = run({ hz, seconds: 20, moving: () => moving }).filter(({ at }) => at > 2000).map(({ step }) => step)
      expect(Math.max(...steps) - Math.min(...steps)).toBeLessThan(0.01)
    }
  })

  it.each(SCREENS)('goes by the true rate of a %i Hz screen where the browser rounds its clock', hz => {
    const pacer = new Pacer()
    let count = 0
    for (let n = 1; n <= hz * 20; n++) if (pacer.tick(Math.round((n * 1000) / hz), true)) count++
    expect(count / 20).toBeCloseTo(hz > 100 ? hz / 2 : hz, 0)
  })

  it.each(SCREENS)('is back at full on the next refresh once something moves, on a %i Hz screen', hz => {
    const drawn = run({ hz, seconds: 20, moving: at => at >= 10_000 })
    const first = drawn.find(({ at }) => at >= 10_000)
    expect(first?.at).toBeLessThan(10_000 + 1000 / 60 + 1)
    expect(rate(drawn, 10, 11)).toBeGreaterThan(58)
  })

  it('goes on from where it was after being held, and catches up after the tab was hidden', () => {
    const pacer = new Pacer()
    run({ hz: 60, seconds: 2, moving: () => true, pacer })
    pacer.held()
    expect(pacer.tick(9000, true)).toEqual({ step: 1000 / 60, measured: 0 })
    pacer.interrupted()
    expect(pacer.tick(19_000, true)).toEqual({ step: 10_000, measured: 0 })
  })

  it('fills a canvas that has been wiped on the next refresh', () => {
    const pacer = new Pacer()
    const [last] = run({ hz: 60, seconds: 10, pacer }).slice(-1)
    expect(pacer.tick(last.at + 1000 / 60, false)).toBeNull()
    pacer.hurry()
    expect(pacer.tick(last.at + 2000 / 60, false)).not.toBeNull()
  })

  it('does not make a slow machine wait twice', () => {
    const drawn = run({ hz: 60, seconds: 20, cost: () => 25 })
    expect(rate(drawn, 2, 20)).toBeCloseTo(30, 0)
  })
})

describe('what Auto is told', () => {
  const nowAndThen = (at: number) => at % 20_000 < 4000

  it.each(SCREENS)('only pictures drawn at full, after another at full, on a %i Hz screen', hz => {
    const drawn = run({ hz, seconds: 120, moving: nowAndThen })
    drawn.forEach(({ at, measured }, i) => {
      const full = nowAndThen(at) && i > 0 && nowAndThen(drawn[i - 1].at)
      expect(measured > 0).toBe(full)
    })
  })

  it.each(SCREENS)('nothing that moves it at rest on a %i Hz screen', hz => {
    expect(govern(run({ hz, seconds: 600 }))).toEqual([])
  })

  it('joins stretches at full, so that short movements still add up to a climb', () => {
    expect(govern(run({ hz: 60, seconds: 300, moving: nowAndThen }))).toEqual(['high'])
  })

  it.each([90, 165])('does not blame the machine for the wait on a %i Hz screen', hz => {
    expect(govern(run({ hz, seconds: 60, moving: () => true }))).toEqual(['high'])
    expect(govern(run({ hz, seconds: 120, moving: () => true }), 'high', 'ultra')).toEqual(['ultra'])
  })

  it('still drops on a machine too slow at full', () => {
    expect(govern(run({ hz: 60, seconds: 20, moving: () => true, cost: () => 30 }), 'high')[0]).toBe('medium')
  })

  it.each(SCREENS)('still drops on a machine too slow even at rest, with a %i Hz screen', hz => {
    expect(govern(run({ hz, seconds: 20, cost: () => 60 }))[0]).toBe('low')
    const scale = new RenderScale()
    for (const { measured } of run({ hz, seconds: 20, cost: () => 60 })) if (measured) scale.frame(measured)
    expect(scale.value).toBeLessThan(1)
  })

  it('takes a hiccup now and then through a long evening for what it is', () => {
    expect(govern(run({ hz: 60, seconds: 3600, cost: at => (at % 3000 < 40 ? 70 : 1) }))).toEqual([])
  })
})

describe('a lease', () => {
  beforeEach(() => { vi.useFakeTimers({ now: 0 }) })
  afterEach(() => {
    vi.advanceTimersByTime(60_000)
    expect(isMoving()).toBe(false)
    vi.useRealTimers()
  })

  it('holds full speed until it is ended, and for half a second more', () => {
    const end = keepMoving('dice')
    vi.advanceTimersByTime(3000)
    expect(isMoving()).toBe(true)
    end()
    vi.advanceTimersByTime(400)
    expect(isMoving()).toBe(true)
    vi.advanceTimersByTime(200)
    expect(isMoving()).toBe(false)
  })

  it('does not end another', () => {
    const [one, two] = [keepMoving('piece'), keepMoving('piece')]
    one()
    one()
    vi.advanceTimersByTime(5000)
    expect(isMoving()).toBe(true)
    two()
  })

  it('ends itself after ten seconds if it was forgotten', () => {
    keepMoving('camera')
    vi.advanceTimersByTime(9900)
    expect(isMoving()).toBe(true)
    vi.advanceTimersByTime(700)
    expect(isMoving()).toBe(false)
  })

  it('is renewed by a show that lasts longer, and stops with it', () => {
    const tell = whileMoving('show')
    for (let at = 0; at < 16_000; at += 100) {
      tell(true)
      expect(isMoving()).toBe(true)
      vi.advanceTimersByTime(100)
    }
    tell(false)
    vi.advanceTimersByTime(600)
    expect(isMoving()).toBe(false)
  })
})
