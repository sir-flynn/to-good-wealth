import { afterEach, expect, it } from 'vitest'
import { director } from './camera/director'
import type { Shot } from './camera/shot'
import { arrived, departed, recentre, thrownInstantly, useBoard, view } from './store'

const viewing = () => useBoard.getState().viewing
const setOut = () => director.ask({ kind: 'place', placeId: 'gleneagles' }, 'asked')

afterEach(() => {
  director.leave('board', 'dream', 'town', 'place')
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
  ['dice are thrown', () => departed('ada')], ['a piece that does not travel is thrown for', thrownInstantly], ['the whole board is asked for', recentre],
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
