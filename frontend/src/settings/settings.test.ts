import { describe, expect, it } from 'vitest'
import { defaultChoices, knownVisits } from './defaults'
import { chipFor, guessLevel, highestLevel, isCramped, type Device } from './device'
import { withLightMaps } from './compact'
import { PRESETS } from './quality'
import { Governor } from './governor'
import type { Level } from './levels'
import { RenderScale } from './renderScale'
import { leaveTopLevel, setAutoLevel, useSettings } from './store'

const laptop: Device = { renderer: '', cores: 8, memory: 8, touch: false, pixels: 1920 * 1080 }

it('asks for the strongest graphics chip only for somebody who chose the top level', () => {
  expect(chipFor('ultra')).toBe('high-performance')
  for (const chosen of ['auto', 'low', 'medium', 'high'] as const) expect(chipFor(chosen)).toBe('default')
})

describe('guessLevel', () => {
  it.each<[string, Partial<Device>, Level]>([
    ['software rendering', { renderer: 'ANGLE (Google, Vulkan (SwiftShader Device))' }, 'low'],
    ['old Intel graphics', { renderer: 'ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11)' }, 'low'],
    ['Intel HD on Linux', { renderer: 'Mesa Intel(R) HD Graphics 520 (SKL GT2)' }, 'low'],
    ['newer integrated graphics', { renderer: 'ANGLE (Intel, Intel(R) Iris(R) Xe Graphics)' }, 'medium'],
    ['two cores', { cores: 2 }, 'low'],
    ['a recent phone', { renderer: 'Adreno (TM) 740', touch: true }, 'medium'],
    ['an old phone', { renderer: 'Adreno (TM) 506', touch: true }, 'low'],
    ['an iPhone', { renderer: 'Apple GPU', touch: true, cores: 6 }, 'medium'],
    ['a gaming laptop', { renderer: 'NVIDIA GeForce RTX 4060 Laptop GPU', cores: 4 }, 'high'],
    ['an unknown 4K machine', { pixels: 3840 * 2160 }, 'medium'],
    ['an ordinary modern laptop', {}, 'high'],
  ])('%s', (_name, device, level) => expect(guessLevel({ ...laptop, ...device })).toBe(level))
})

describe('highestLevel', () => {
  it.each<[string, Level]>([
    ['ANGLE (NVIDIA, NVIDIA GeForce RTX 3070 Direct3D11 vs_5_0 ps_5_0)', 'ultra'],
    ['NVIDIA GeForce RTX 4080 Laptop GPU', 'ultra'],
    ['AMD Radeon RX 6800 XT', 'ultra'],
    ['ANGLE (Apple, ANGLE Metal Renderer: Apple M3 Max, Unspecified Version)', 'ultra'],
    ['NVIDIA GeForce RTX 3070 Ti Laptop GPU', 'high'],
    ['NVIDIA GeForce RTX 3060', 'high'],
    ['NVIDIA GeForce GTX 1060 6GB', 'high'],
    ['AMD Radeon RX 6800M', 'high'],
    ['Apple M2 Pro', 'high'],
    ['', 'high'],
  ])('%s', (renderer, level) => expect(highestLevel(renderer)).toBe(level))
})

it('knows a phone, or a laptop short of memory', () => {
  expect(isCramped({ touch: true, memory: 8 })).toBe(true)
  expect(isCramped({ touch: false, memory: 4 })).toBe(true)
  expect(isCramped({ touch: false, memory: 0 })).toBe(false)
})

it('drops when every frame takes a quarter of a second, but forgives a single long one', () => {
  expect(run('high', 20, () => 400)).toEqual(['medium', 'low'])
  expect(run('high', 20, (_level, at) => (at > 6000 && at < 6100 ? 900 : 17))).not.toContain('medium')
})

describe('RenderScale', () => {
  const settle = (frameMs: (scale: number) => number) => {
    const scale = new RenderScale()
    for (let at = 0; at < 30_000; at += frameMs(scale.value)) scale.frame(frameMs(scale.value))
    return scale.value
  }
  it('leaves a machine that copes alone', () => expect(settle(() => 20)).toBe(1))
  it('sheds resolution only until it copes', () => expect(settle((scale) => 60 * scale * scale)).toBe(0.75))
  it('never goes below half', () => expect(settle(() => 300)).toBe(0.5))
})

/** Runs the governor against a machine whose frame time depends on the level. */
function run(start: Level, seconds: number, frameMs: (level: Level, at: number) => number, highest: Level = 'high') {
  const governor = new Governor(start, highest)
  const changes: Level[] = []
  let level = start
  for (let at = 0; at < seconds * 1000; ) {
    const delta = frameMs(level, at)
    at += delta
    const next = governor.frame(delta)
    if (next) changes.push((level = next))
  }
  return changes
}

describe('Governor', () => {
  it('leaves a level that is merely adequate alone', () => {
    expect(run('medium', 600, () => 20)).toEqual([])
  })
  it('climbs one level above its start when there is room, and no further', () => {
    expect(run('medium', 600, () => 8)).toEqual(['high'])
  })
  it('climbs to the top only on a graphics card known to manage it', () => {
    expect(run('high', 600, () => 8)).toEqual([])
    expect(run('high', 600, () => 8, 'ultra')).toEqual(['ultra'])
  })
  it('gives the top level a single chance', () => {
    expect(run('high', 3600, (level) => (level === 'ultra' ? 30 : 16.7), 'ultra')).toEqual(['ultra', 'high'])
  })
  it('keeps the top level only while it holds sixty frames a second', () => {
    expect(run('high', 3600, (level) => (level === 'ultra' ? 21 : 16.7), 'ultra')).toEqual(['ultra', 'high'])
    expect(run('high', 3600, () => 16.7, 'ultra')).toEqual(['ultra'])
  })
  it('gives up the top level if it costs a quick screen its smoothness', () => {
    expect(run('high', 3600, (level) => (level === 'ultra' ? 14 : 6.9), 'ultra')).toEqual(['ultra', 'high'])
    expect(run('high', 3600, (level) => (level === 'ultra' ? 8.4 : 6.9), 'ultra')).toEqual(['ultra'])
  })
  it('drops to the bottom on a very slow machine and stays', () => {
    expect(run('high', 600, () => 60)).toEqual(['medium', 'low'])
  })
  it('gives up on a level that keeps failing instead of flapping', () => {
    expect(run('medium', 3600, (level) => (level === 'high' ? 30 : 16.7))).toEqual(['high', 'medium', 'high', 'medium'])
  })
  it('goes back up when a drop makes no difference, as with a browser held at 30 frames a second', () => {
    expect(run('high', 600, () => 1000 / 30)).toEqual(['medium', 'high'])
  })
  it('still drops if it gets slower than the cap', () => {
    expect(run('high', 60, (level, at) => (at < 30_000 || level !== 'high' ? 1000 / 30 : 50))).toEqual(['medium', 'high', 'medium'])
  })
  it('does not take smooth frames at a reduced resolution for spare power', () => {
    const governor = new Governor('low', 'high')
    for (let i = 0; i < 5000; i++) expect(governor.frame(8, false)).toBeNull()
  })
  it('ignores a single stall and a short slow patch', () => {
    expect(run('high', 60, (_level, at) => (at > 10_000 && at < 11_500 ? 30 : 20))).toEqual([])
    const governor = new Governor('high', 'high')
    for (let i = 0; i < 1000; i++) expect(governor.frame(i % 100 === 0 ? 900 : 20)).toBeNull()
  })
})

describe('store', () => {
  it('resolves quality and only lets Auto move it', () => {
    const { set } = useSettings.getState()
    set({ quality: 'ultra' })
    expect(useSettings.getState().activeQuality).toBe('ultra')
    setAutoLevel('low')
    expect(useSettings.getState().activeQuality).toBe('ultra')
    set({ quality: 'auto' })
    setAutoLevel('low')
    expect(useSettings.getState().activeQuality).toBe('low')
    set({ music: 0.2 })
    expect(useSettings.getState().activeQuality).toBe('low')
  })
  it('comes down from the top level for good once the graphics card has given up on it', () => {
    const { set } = useSettings.getState()
    for (const [quality, after] of [['ultra', 'high'], ['high', 'high'], ['low', 'low']] as const) {
      set({ quality })
      leaveTopLevel()
      expect(useSettings.getState()).toMatchObject({ quality: after, activeQuality: after })
    }
  })
  it('starts calm for reduced motion', () => {
    expect(defaultChoices(true)).toMatchObject({ sky: 'dusk', weather: false, reducedMotion: true })
  })
})

it('has fine maps from the medium level up, and light ones where memory is short', () => {
  expect((['low', 'medium', 'high', 'ultra'] as const).map((level) => PRESETS[level].maps)).toEqual(['light', 'fine', 'fine', 'fine'])
  expect(withLightMaps(PRESETS.high)).toEqual({ ...PRESETS.high, maps: 'light', place: 'phone' })
})

it('goes to see what it would by default when what was kept about the towns means nothing', () => {
  expect(['mine', 'none', 'all'].map(knownVisits)).toEqual(['mine', 'none', 'all'])
  expect(['some', null, 3, undefined].map(knownVisits)).toEqual(['all', 'all', 'all', 'all'])
})
