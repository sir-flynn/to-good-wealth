import { describe, expect, it } from 'vitest'
import { isFinalStretch, layersFor, musicFor, type Sky } from './background'
import { countdownCue, isHoldingUp, secondsLeft } from './countdown'
import { card, game, player } from './fixtures'
import { Follower } from './follow'

const day: Sky = { phase: 'day', weather: 'clear', intensity: 1, wind: 0.2 }
const night: Sky = { phase: 'night', weather: 'storm', intensity: 1, wind: 1 }
const rich = (cash: number, stamps: number) =>
  game({ players: [player('me'), player('bea', { ring: 'outer', cash, stamps: Array.from({ length: stamps }, (_, i) => ({ name: `${i}` })) })] })

const shown = (watching: string[]) => ({ winnerIds: ['bea', 'me'], scores: [], decided: 'shared' as const, loose: [], epilogues: [], watching })

describe('music', () => {
  it.each([
    ['title', null, day, 'title'],
    ['lobby', game({ phase: 'lobby' }), day, 'lobby'],
    ['the Grind by day', game(), day, 'grind-day'],
    ['the Grind late', game(), night, 'grind-late'],
    ['the Good Life by day', game({ players: [player('me', { ring: 'outer' })] }), day, 'good-life-day'],
    ['the Good Life by evening', game({ players: [player('me', { ring: 'outer' })] }), night, 'good-life-evening'],
    ['winning', game({ phase: 'over', winnerId: 'me' }), day, 'victory'],
    ['being shown how it ended', game({ phase: 'over', winnerId: 'me', result: shown(['me']) }), day, 'results'],
    ['sharing a win', game({ phase: 'over', winnerId: 'bea', result: shown([]) }), day, 'victory'],
    ['losing', game({ phase: 'over', winnerId: 'bea' }), day, 'results'],
  ])('%s', (_name, state, sky, id) => expect(musicFor(state, 'me', sky, false).playlist).toBe(id))

  it('enters the final stretch once and does not dither', () => {
    expect(isFinalStretch(rich(2_900_000, 8), false)).toBe(false)
    expect(isFinalStretch(rich(3_100_000, 7), false)).toBe(true)
    expect(isFinalStretch(rich(2_900_000, 7), true)).toBe(true)
    expect(isFinalStretch(rich(1_000_000, 7), true)).toBe(false)
  })
})

describe('background sound', () => {
  it('follows the time of day and the weather', () => {
    expect(Object.keys(layersFor(null, null, day))).toEqual(['amb-desert-morning'])
    expect(Object.keys(layersFor(null, null, night)).sort()).toEqual(['amb-fireplace', 'amb-lake-dusk', 'amb-rain', 'amb-wind-high'])
  })
  it('goes where the player goes', () => {
    const place = { id: 'x', name: '', category: 'harbour' as const, lat: 0, lng: 0 }
    expect(layersFor(game({ phase: 'card', card: card({ place }) }), 'me', day)).toMatchObject({ 'amb-harbour': 0.9, 'amb-desert-morning': 0.35 })
    const dream = game({ phase: 'card', card: card({ kind: 'dream' }), players: [player('me', { ring: 'outer', pos: 4 })] })
    expect(layersFor(dream, 'me', day)).toHaveProperty('amb-pool')
  })
})

describe('countdown', () => {
  it('sounds only for whoever is holding things up', () => {
    expect(isHoldingUp(game({ deadline: 1 }), 'me')).toBe(true)
    expect(isHoldingUp(game({ deadline: 1 }), 'bea')).toBe(false)
    expect(isHoldingUp(game({ deadline: 1, phase: 'card', waiting: ['bea'] }), 'bea')).toBe(true)
    expect(isHoldingUp(game(), 'me')).toBe(false)
  })
  it('ticks once a second for the last twenty, then says time is up', () => {
    const ids: string[] = []
    let left = Infinity
    for (let now = 0; now <= 32_000; now += 250) {
      const next = secondsLeft(30_000, now)
      const cue = countdownCue(left, next)
      if (cue) ids.push(cue.id)
      left = next
    }
    expect(ids).toEqual([...Array(15).fill('timer-tick'), ...Array(5).fill('timer-tick-last'), 'timer-up'])
  })
})

describe('Follower', () => {
  const live = true
  it('stays quiet on first sight and after a reconnection', () => {
    const follower = new Follower()
    const [a, b, c, d] = [1, 2, 3, 4].map((turnNo) => game({ turnNo }))
    expect(follower.next({ state: a, live })).toBeNull()
    expect(follower.next({ state: b, live })).toBe(a)
    expect(follower.next({ state: b, live: false })).toBeNull()
    expect(follower.next({ state: b, live })).toBeNull() // connected again, still showing the old state
    expect(follower.next({ state: c, live })).toBeNull() // the catch-up
    expect(follower.next({ state: d, live })).toBe(c)
  })
  it('adopts what it was told to and carries on', () => {
    const follower = new Follower()
    const [a, b] = [game(), game()]
    follower.adopt(a)
    expect(follower.next({ state: b, live })).toBe(a)
    expect(follower.next({ state: game({ code: 'WXYZ' }), live })).toBeNull()
  })
})
