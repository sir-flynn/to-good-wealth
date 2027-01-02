import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { useGame } from '../net/store'
import { director } from './camera/director'
import type { Shot } from './camera/shot'
import { arrived, departed, lookAt, lookBack, lookWide, recentre, showDream, thrownInstantly, useBoard, view } from './store'

const isWide = () => useBoard.getState().wide

const viewing = () => useBoard.getState().viewing
const setOut = () => director.ask({ kind: 'place', placeId: 'gleneagles' }, 'asked')

afterEach(() => {
  director.leave('board', 'dream', 'house', 'town', 'place')
  useBoard.setState({ viewing: null, shot: null, moving: [], recentred: 0 })
})

it('looks at a dream, at another, and at the board again', () => {
  view('lake-cabin')
  expect(viewing()).toEqual({ dreamId: 'lake-cabin', plot: 1 })
  expect(director.visit?.subject).toEqual({ kind: 'dream', dreamId: 'lake-cabin', plot: 1 })
  view('starbonne')
  expect(viewing()).toEqual({ dreamId: 'starbonne', plot: 2 })
  view(null)
  expect([viewing(), director.visit]).toEqual([null, null])
})

it('keeps the same thing in view when it is asked for twice, so that nothing is drawn afresh', () => {
  view('lake-cabin')
  const before = viewing()
  view('lake-cabin')
  expect(viewing()).toBe(before)
})

it.each([
  ['dice are thrown', () => departed('ada')], ['a piece that does not travel is thrown for', () => thrownInstantly('ada')], ['the whole board is asked for', recentre],
])('leaves the dream when %s', (_, happens) => {
  view('lake-cabin')
  happens()
  expect([viewing(), director.visit]).toEqual([null, null])
})

it('leaves a dream once for each piece that sets off, however often it is told', () => {
  departed('ada')
  view('lake-cabin')
  departed('ada')
  expect(viewing()?.dreamId).toBe('lake-cabin')
  arrived('ada', { ring: 'inner', pos: 3 })
  expect(useBoard.getState().moving).toEqual([])
})

it('does not call a player back from a journey because somebody else has thrown', () => {
  const journey = setOut()
  expect(viewing()).toBeNull()
  departed('bea')
  view(null)
  recentre()
  expect(director.visit).toBe(journey)
})

it('has the reel take the camera from anything but the dream it shows', () => {
  setOut()
  useBoard.setState({ shot: {} as Shot })
  expect(director.visit).toBeNull()
  view('lake-cabin')
  expect(viewing()?.dreamId).toBe('lake-cabin')
  const journey = setOut()
  view(null)
  expect(director.visit).toBeNull()
  useBoard.setState({ shot: null })
  expect(director.visit).toBe(journey)
})

it('leaves a traveller where they are when a piece lands by a dream', () => {
  const journey = setOut()
  view('lake-cabin')
  expect(director.visit).toBe(journey)
  expect(viewing()).toBeNull()
})

describe('the whole bay', () => {
  it('stays in view while others play, until the player throws, asks for the board or looks at a dream', () => {
    useGame.setState({ myId: 'ada' })
    for (const ends of [() => departed('ada'), () => lookWide(false), recentre, () => view('lake-cabin')]) {
      lookWide(true)
      departed('bea')
      expect(isWide()).toBe(true)
      ends()
      expect(isWide()).toBe(false)
      view(null)
      useBoard.setState({ moving: [] })
    }
    useGame.setState({ myId: null })
  })

  it('gives way to the first throw of anybody when nobody asked for it', () => {
    director.ask({ kind: 'board', view: 'wide' }, 'mine', 4)
    expect(isWide()).toBe(true)
    departed('bea')
    expect(isWide()).toBe(false)
  })

  it('is what a journey that begins by itself has to wait for', () => {
    lookWide(true)
    const early = director.ask({ kind: 'place', placeId: 'gleneagles' }, 'mine')
    expect([isWide(), director.visit === early]).toEqual([true, false])
    early.end()
    lookWide(false)
    const journey = director.ask({ kind: 'place', placeId: 'gleneagles' }, 'mine')
    expect([isWide(), director.visit === journey]).toEqual([false, true])
  })

  it('does not call a traveller home', () => {
    const journey = setOut()
    lookWide(true)
    expect([director.visit, isWide()]).toEqual([journey, false])
  })
})

describe('a dream that a card shows by itself', () => {
  const town = () => director.ask({ kind: 'town', playerId: 'ada' }, 'asked')
  const bay = () => { lookWide(true); return director.visit! }

  it.each([['a town', town], ['the whole bay', bay]])('does not take a player from %s that they asked for, and is seen afterwards if it is still up', (_, ask) => {
    const theirs = ask()
    const end = showDream('starbonne')
    expect([director.visit, viewing()]).toEqual([theirs, null])
    end()
    expect(director.visit).toBe(theirs)
    showDream('lake-cabin')
    theirs.end()
    expect(viewing()?.dreamId).toBe('lake-cabin')
  })

  it.each([['a town', town], ['the whole bay', bay]])('gives way to a dream that the player presses in %s', (_, ask) => {
    ask()
    const end = showDream('starbonne')
    view('lake-cabin')
    end()
    expect(viewing()?.dreamId).toBe('lake-cabin') // it does not go with the card either
  })

  it('has the camera when nobody asked for anything, until the card goes', () => {
    const end = showDream('starbonne')
    expect(viewing()?.dreamId).toBe('starbonne')
    end()
    expect([viewing(), director.visit]).toEqual([null, null])
  })

  it('leaves a traveller where they are, and does not wait for them', () => {
    const journey = setOut()
    showDream('starbonne')
    expect(director.visit).toBe(journey)
    journey.end()
    expect(viewing()).toBeNull()
  })
})

describe('what a player has pressed to look at', () => {
  const seen = () => { const { viewing, house, looking } = useBoard.getState(); return [viewing?.dreamId ?? (house ? 'house' : null), looking] }
  beforeEach(() => { useGame.setState({ myId: 'ada' }); useBoard.setState({ picture: 'drawn' }) })
  afterEach(() => { useGame.setState({ myId: null }); useBoard.setState({ picture: 'loading' }) })

  it.each(['lake-cabin', 'house'] as const)('is gone to, and left by another press: %s', (what) => {
    lookAt(what)
    expect(seen()).toEqual([what, true])
    lookAt(what)
    expect([...seen(), director.visit]).toEqual([null, false, null])
  })

  it('goes from one to another', () => {
    for (const what of ['lake-cabin', 'house', 'starbonne'] as const) {
      lookAt(what)
      expect(seen()).toEqual([what, true])
    }
    lookBack()
    expect(seen()).toEqual([null, false])
  })

  it.each(['lake-cabin', 'house'] as const)('stays while others throw and walk, but not for a throw of their own: %s', (what) => {
    for (const mine of [() => departed('ada'), () => thrownInstantly('ada'), recentre]) {
      lookAt(what)
      departed('bea')
      thrownInstantly('cem')
      arrived('bea', { ring: 'inner', pos: 3 })
      expect(seen()).toEqual([what, true])
      mine()
      expect(seen()).toEqual([null, false])
      useBoard.setState({ moving: [] })
    }
  })

  it('is not taken from them by the card of somebody else, whose dream comes up only if it is still there', () => {
    lookAt('lake-cabin')
    const first = showDream('starbonne')
    expect(seen()).toEqual(['lake-cabin', true])
    first()
    showDream('alpine-winter')
    lookBack()
    expect(seen()).toEqual(['alpine-winter', false])
    departed('bea')
    expect(seen()).toEqual([null, false])
  })

  it('may be pressed while a card shows a dream, and is not taken away with that card', () => {
    const end = showDream('starbonne')
    expect(seen()).toEqual(['starbonne', false])
    lookAt('house')
    end()
    expect(seen()).toEqual(['house', true])
  })

  it('takes the place of the whole bay, and gives way to it', () => {
    lookWide(true)
    lookAt('house')
    expect([isWide(), ...seen()]).toEqual([false, 'house', true])
    lookWide(true)
    expect([isWide(), ...seen()]).toEqual([true, null, false])
  })

  it('does not call a traveller home', () => {
    const journey = setOut()
    lookAt('house')
    expect([director.visit, ...seen()]).toEqual([journey, null, false])
  })
})
