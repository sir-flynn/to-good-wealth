import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Director, type Subject, type Why } from './director'

const ORDER: Why[] = ['reel', 'hand', 'needed', 'asked', 'mine', 'theirs']
const place = (placeId: string): Subject => ({ kind: 'place', placeId })
const town: Subject = { kind: 'town', playerId: 'bea' }
const dream: Subject = { kind: 'dream', dreamId: 'lake-cabin', plot: 1 }

let director: Director
beforeEach(() => {
  vi.useFakeTimers()
  director = new Director()
})
afterEach(() => { vi.useRealTimers() })

describe('the order of command', () => {
  it.each(ORDER.flatMap((now, i) => ORDER.map((next, j) => [now, next, j <= i] as const)))('%s, then %s: takes over %s', async (now, next, takesOver) => {
    const first = director.ask(place('first'), now)
    const second = director.ask(place('second'), next)
    expect(director.visit).toBe(takesOver ? second : first)
    if (takesOver) await expect(first.ended).resolves.toBe('overruled')
  })

  it.each([['the reel', 'setReel'], ['being needed', 'setNeeded']] as const)('%s ends a visit away from the board, and holds back the next until it is over', async (_, hold) => {
    const away = director.ask(place('gleneagles'), 'asked')
    director[hold](true)
    expect(director.visit).toBeNull()
    await expect(away.ended).resolves.toBe('overruled')
    const later = director.ask(town, 'mine')
    expect(director.visit).toBeNull()
    director[hold](false)
    expect(director.visit).toBe(later)
  })

  it('has a dinner in the sky away from the board too, so the table calls them back from it', async () => {
    const dinner = director.ask({ kind: 'dinner' }, 'asked')
    expect(director.free).toBe(false)
    const journey = director.ask(place('gleneagles'), 'mine')
    expect(director.visit).toBe(dinner)
    director.setNeeded(true)
    await expect(dinner.ended).resolves.toBe('overruled')
    journey.end()
    expect(director.visit).toBeNull()
  })

  it('begins nothing under a hand on the picture, and interrupts nothing with it', () => {
    const away = director.ask(place('gleneagles'), 'asked')
    director.setHand(true)
    expect(director.visit).toBe(away)
    away.end()
    const next = director.ask(town, 'theirs')
    expect(director.visit).toBeNull()
    director.setHand(false)
    expect(director.visit).toBe(next)
  })

  it('waits for every hold to end', () => {
    director.setHand(true)
    director.setNeeded(true)
    const visit = director.ask(town, 'mine')
    director.setHand(false)
    expect(director.visit).toBeNull()
    director.setNeeded(false)
    expect(director.visit).toBe(visit)
  })

  it('never holds back a dream, which may be on the card to be answered', () => {
    director.setReel(true)
    director.setHand(true)
    director.setNeeded(true)
    const visit = director.ask(dream, 'asked')
    expect(director.visit).toBe(visit)
    director.setNeeded(false)
    director.setNeeded(true)
    expect(director.visit).toBe(visit)
  })
})

describe('waiting', () => {
  it('lets one visit wait: the newest of the highest rank', async () => {
    const now = director.ask(place('now'), 'asked')
    const theirs = director.ask(town, 'theirs')
    const mine = director.ask(place('mine'), 'mine')
    await expect(theirs.ended).resolves.toBe('overruled')
    const late = director.ask(town, 'theirs')
    await expect(late.ended).resolves.toBe('overruled')
    const newer = director.ask(place('newer'), 'mine')
    await expect(mine.ended).resolves.toBe('overruled')
    now.end()
    expect(director.visit).toBe(newer)
    newer.end()
    expect(director.visit).toBeNull()
  })

  it('never begins one that was ended first', async () => {
    const now = director.ask(place('now'), 'asked')
    const waiting = director.ask(town, 'mine')
    waiting.end()
    await expect(waiting.ended).resolves.toBe('finished')
    now.end()
    expect(director.visit).toBeNull()
  })
})

describe('a visit', () => {
  it('lasts as long as was asked, counted from when it begins', async () => {
    const now = director.ask(place('now'), 'asked', 5)
    const next = director.ask(town, 'mine', 3)
    vi.advanceTimersByTime(4900)
    expect(director.visit).toBe(now)
    vi.advanceTimersByTime(200)
    await expect(now.ended).resolves.toBe('finished')
    expect(director.visit).toBe(next)
    vi.advanceTimersByTime(2800)
    expect(director.visit).toBe(next)
    vi.advanceTimersByTime(200)
    expect(director.visit).toBeNull()
  })

  it('stays until it is ended when no time was given, and leaves later ones alone', () => {
    const first = director.ask(town, 'mine')
    vi.advanceTimersByTime(3_600_000)
    expect(director.visit).toBe(first)
    const second = director.ask(town, 'mine')
    first.end()
    expect(director.visit).toBe(second)
  })

  it('is left by kind, waiting ones too', () => {
    director.ask(dream, 'asked')
    director.ask(dream, 'mine')
    director.leave('dream')
    expect(director.visit).toBeNull()
    const away = director.ask(place('gleneagles'), 'mine')
    director.leave('dream', 'town')
    expect(director.visit).toBe(away)
  })

  it('is told to watchers once for each change', () => {
    const seen: (string | null)[] = []
    const stop = director.watch(visit => seen.push(visit && visit.why))
    const now = director.ask(dream, 'asked')
    director.ask(town, 'mine')
    now.end()
    director.setNeeded(true)
    stop()
    director.setNeeded(false)
    director.ask(dream, 'asked')
    expect(seen).toEqual(['asked', 'mine', null])
  })
})
