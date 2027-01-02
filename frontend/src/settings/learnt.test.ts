import { describe, expect, it, vi } from 'vitest'
import { Governor } from './governor'
import { keep, learnSlow, learnSmooth, nothingLearnt, recall, startingLevel, timesTooSlow } from './learnt'
import type { Level } from './levels'

const HD = 1920 * 1080
const DAY = 24 * 60 * 60 * 1000
const fresh = nothingLearnt('card')
const begin = (learnt = fresh, { guess = 'medium' as Level, highest = 'high' as Level, pixels = HD, now = DAY } = {}) => startingLevel(guess, highest, learnt, pixels, now)

describe('where Auto begins', () => {
  it('is at the guess the first time', () => expect(begin()).toBe('medium'))

  it('is below a level that was too much the last time', () => {
    const learnt = learnSlow(fresh, 'medium', HD, DAY)
    expect(begin(learnt)).toBe('low')
    expect(begin(learnSlow(learnt, 'high', HD, DAY), { guess: 'high' })).toBe('low')
    expect(begin(learnSlow(fresh, 'high', HD, DAY), { guess: 'high' })).toBe('medium')
  })

  it('is at the guess again in a much smaller window, or a week later', () => {
    const learnt = learnSlow(fresh, 'medium', HD, DAY)
    expect(begin(learnt, { pixels: HD / 2 })).toBe('medium')
    expect(begin(learnt, { pixels: HD * 2 })).toBe('low')
    expect(begin(learnt, { now: 9 * DAY })).toBe('medium')
    expect(begin(learnt, { now: 0 })).toBe('medium') // the clock was put back
  })

  it('is above the guess where that went well, but not in a much larger window, nor above what the card may have', () => {
    const learnt = learnSmooth(fresh, 'high', HD, DAY)
    expect(begin(learnt)).toBe('high')
    expect(begin(learnt, { pixels: HD * 2 })).toBe('medium')
    expect(begin(learnt, { highest: 'medium' })).toBe('medium')
  })

  it('never goes below the guess because a lower level went well', () => expect(begin(learnSmooth(fresh, 'low', HD, DAY))).toBe('medium'))
})

it('forgives a level that copes after all, and those below it', () => {
  const learnt = learnSlow(learnSlow(learnSlow(fresh, 'low', HD, DAY), 'medium', HD, DAY), 'high', HD, DAY)
  const after = learnSmooth(learnt, 'medium', HD, DAY)
  expect((['low', 'medium', 'high'] as const).map((level) => timesTooSlow(after, level, HD, DAY))).toEqual([0, 0, 1])
  expect(begin(after)).toBe('medium')
})

describe('the governor with what was learnt', () => {
  function run(learnt: typeof fresh, seconds: number, ms: (level: Level) => number, guess: Level = 'medium') {
    let level = begin(learnt, { guess })
    const levels = [level]
    const governor = new Governor(level, 'high', guess, (each) => timesTooSlow(learnt, each, HD, DAY))
    governor.onLearn = (each, copes) => { learnt = (copes ? learnSmooth : learnSlow)(learnt, each, HD, DAY) }
    for (let at = 0; at < seconds * 1000; at += ms(level)) {
      const next = governor.frame(ms(level))
      if (next) levels.push(level = next)
    }
    return { levels, learnt }
  }
  const slowOnMedium = (level: Level) => (level === 'low' ? 16.7 : 30)
  const good = () => 8

  it('finds a slow machine out once, tries once more the next time and then begins right', () => {
    const first = run(fresh, 60, slowOnMedium)
    expect(first.levels).toEqual(['medium', 'low'])
    const second = run(first.learnt, 600, slowOnMedium)
    expect(second.levels).toEqual(['low', 'medium', 'low'])
    expect(run(second.learnt, 600, slowOnMedium).levels).toEqual(['low'])
  })

  it('has a good computer that was busy the last time climb all the way back', () => {
    const busy = learnSlow(learnSlow(fresh, 'medium', HD, DAY), 'high', HD, DAY)
    const { levels, learnt } = run(busy, 600, good, 'high')
    expect(levels).toEqual(['low', 'medium', 'high'])
    expect(begin(learnt, { guess: 'high' })).toBe('high')
  })

  it('learns nothing from a browser that is held at thirty pictures a second', () => {
    const { levels, learnt } = run(fresh, 60, () => 1000 / 30)
    expect(levels).toEqual(['medium', 'low', 'medium'])
    expect(begin(learnt)).toBe('medium')
  })

  it('remembers a level that is hopeless even if the page is left straight after', () => {
    const governor = new Governor('medium', 'high')
    const learn = (governor.onLearn = vi.fn())
    while (!governor.frame(90));
    expect(learn.mock.calls).toEqual([['medium', false]])
  })

  it('leaves a level at once when the card alone takes far too long for it, but not for a little', () => {
    const governor = new Governor('medium', 'high')
    const learn = (governor.onLearn = vi.fn())
    expect(governor.hear(28)).toBeNull()
    expect(governor.hear(45)).toBe('low')
    expect(learn.mock.calls).toEqual([['medium', false]])
    expect(governor.hear(45)).toBeNull()
  })
})

it('keeps it for the same card alone, and takes no harm from anything else that was kept', () => {
  const store = new Map<string, string>()
  vi.stubGlobal('localStorage', { getItem: (key: string) => store.get(key) ?? null, setItem: (key: string, value: string) => store.set(key, value) })
  const learnt = learnSlow(fresh, 'medium', HD, DAY)
  keep(learnt)
  expect(recall('card')).toEqual(learnt)
  expect(recall('another')).toEqual(nothingLearnt('another'))
  for (const odd of ['{', 'null', '3', '{"renderer":"card"}', '{"renderer":"card","slow":null}']) {
    store.set('tgw-pace-2', odd)
    expect(recall('card')).toEqual(fresh)
  }
  vi.stubGlobal('localStorage', undefined)
  expect(recall('card')).toEqual(fresh)
  expect(() => keep(learnt)).not.toThrow()
  vi.unstubAllGlobals()
})
