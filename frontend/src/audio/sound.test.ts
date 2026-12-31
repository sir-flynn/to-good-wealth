import { describe, expect, it, vi } from 'vitest'
import spec from '../../../audio/spec.json'
import recorded from '../../public/audio/manifest.json'
import { defaultChoices } from '../settings/defaults'
import { Library } from './library'
import { draw, PLAYLIST_IDS, tracksOf } from './playlists'
import { seamless } from './seamless'
import { STAND_INS } from './standIns'
import { Variations } from './variations'
import { Voices } from './voices'
import { busLevels } from './volumes'

describe('Variations', () => {
  it('never repeats and uses every take', () => {
    const variations = new Variations()
    const picks = Array.from({ length: 200 }, () => variations.pick('car-step', 4))
    expect(new Set(picks).size).toBe(4)
    expect(picks.every((pick, i) => i === 0 || pick !== picks[i - 1])).toBe(true)
    expect(variations.pick('stamp', 1)).toBe(0)
  })
})

describe('playlists', () => {
  it('mixes the main themes without playing one twice running', () => {
    const themes = tracksOf('title')
    const heard: (string | null)[] = []
    for (let i = 0; i < 100; i += 1) heard.push(draw(themes, heard.at(-1) ?? null))
    expect(new Set(heard)).toEqual(new Set(themes))
    expect(heard.every((id, i) => i === 0 || id !== heard[i - 1])).toBe(true)
  })
  it('repeats a lone track and stays silent with none', () => {
    expect(draw(['victory'], 'victory')).toBe('victory')
    expect(draw([], null)).toBeNull()
  })
})

describe('Voices', () => {
  it('replaces the oldest copy of a cue, then the oldest of all', () => {
    const voices = new Voices(3, 2)
    const stops = Array.from({ length: 5 }, () => vi.fn())
    voices.add('a', stops[0])
    voices.add('a', stops[1])
    voices.add('a', stops[2])
    expect(stops[0]).toHaveBeenCalledOnce()
    const finished = voices.add('b', stops[3])
    voices.add('c', stops[4])
    expect(stops[1]).toHaveBeenCalledOnce()
    finished()
    voices.add('d', vi.fn())
    expect(stops[2]).not.toHaveBeenCalled()
  })
  it('fades out some cues and leaves the rest', () => {
    const voices = new Voices(10, 2)
    const [firework, click] = [vi.fn(), vi.fn()]
    voices.add('win-fireworks', firework)
    voices.add('ui-click', click)
    voices.endAll((id) => !id.startsWith('ui-'), 0.5)
    voices.endAll((id) => !id.startsWith('ui-'), 0.5)
    expect(firework.mock.calls).toEqual([[0.5]])
    expect(click).not.toHaveBeenCalled()
  })
})

describe('seamless', () => {
  it('joins its end to its beginning', () => {
    const wave = Float32Array.from({ length: 1000 }, (_, i) => Math.sin(i / 37))
    const loop = seamless(wave, 100)
    expect(loop).toHaveLength(900)
    expect(loop[0]).toBeCloseTo(wave[900], 5)
    expect(loop[500]).toBe(wave[500])
  })
})

describe('busLevels', () => {
  it('silences everything when muted', () => {
    expect(busLevels({ ...defaultChoices(false), muted: true }).master).toBe(0)
    expect(busLevels({ ...defaultChoices(false), music: 0.5 }).music).toBe(0.25)
    expect(busLevels({ ...defaultChoices(false), musicOn: false }).music).toBe(0)
  })
})

describe('stand-ins', () => {
  const files = (...ids: string[]) => Object.fromEntries(ids.map((id) => [id, { type: 'sfx', name: id, files: [`sfx/${id}.mp3`] }]))
  const library = async (manifest: object) => {
    vi.stubGlobal('fetch', async () => Response.json(manifest))
    const made = new Library()
    await made.ready
    vi.unstubAllGlobals()
    return made
  }

  it('are heard until a cue has files of its own', async () => {
    const [cue, instead] = Object.entries(STAND_INS)[0]
    expect((await library(files(instead))).files(cue)).toEqual([`sfx/${instead}.mp3`])
    expect((await library(files(instead, cue))).files(cue)).toEqual([`sfx/${cue}.mp3`])
    expect((await library({})).files(cue)).toEqual([])
    expect((await library(files(instead))).files('card-in')).toEqual([])
  })

  it('stand in for cues in the spec, and are recorded themselves', () => {
    for (const [cue, instead] of Object.entries(STAND_INS)) {
      expect(spec.some(({ id }) => id === cue), cue).toBe(true)
      expect(Object.keys(recorded), instead).toContain(instead)
    }
  })
})

describe('cue ids', () => {
  const sources = import.meta.glob<string>(['../**/*.{ts,tsx}', '!../**/*.test.ts'], { query: '?raw', import: 'default', eager: true })
  const known = new Set(spec.map((cue) => cue.id))
  const PREFIXES = '(?:ui|lobby|net|dice|car|board|camera|globe|card|choose|money|buy|sell|loan|bill|visit|dream|setback|timer|win|sting|amb|venture|passport|honour)'

  it('all exist in the spec', () => {
    const own = Object.entries(sources).filter(([file]) => file.startsWith('./'))
    const used = own.flatMap(([, text]) => [...text.matchAll(new RegExp(`'(${PREFIXES}-[a-z-]+[a-z])'`, 'g'))].map((m) => m[1]))
    const played = Object.values(sources).flatMap((text) =>
      [...text.matchAll(/(?:audio\.play\(|\bcue=)([^)>\n]*)/g)].flatMap((m) => [...m[1].matchAll(/['"]([a-z]+-[a-z-]+)['"]/g)].map((id) => id[1])))
    expect(PLAYLIST_IDS.flatMap(tracksOf).filter((id) => !known.has(id))).toEqual([])
    expect(used.length).toBeGreaterThan(60)
    expect([...new Set([...used, ...played])].filter((id) => !known.has(id))).toEqual([])
  })
})
