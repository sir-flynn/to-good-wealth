import { expect, it } from 'vitest'
import { clearForNames, keptFor, placeNames, whoseIs } from './bayNames'

const clear = { top: 60, right: 0, bottom: 200, left: 0 }
const name = (x: number, y: number) => ({ x, y, wide: 120, high: 44 })

it('leaves a name where it belongs while there is room', () => {
  expect(placeNames([name(200, 100), name(400, 100)], 800, 600, clear)).toEqual([{ x: 200, y: 100 }, { x: 400, y: 100 }])
})

it('moves the later of two that would lie on each other, or leaves it out', () => {
  expect(placeNames([name(200, 100), name(210, 130)], 800, 600, clear)).toEqual([{ x: 200, y: 100 }, { x: 210, y: 154 }])
  expect(placeNames([name(200, 100), name(210, 100)], 800, 600, clear)).toEqual([{ x: 200, y: 100 }, null])
})

it('keeps every name inside the window and off the table, as near as it can be to where it belongs', () => {
  expect(placeNames([name(10, 100), name(790, 100)], 800, 600, clear)).toEqual([{ x: 68, y: 100 }, { x: 732, y: 100 }])
  expect(placeNames([name(400, 390), name(400, 30), name(900, 100)], 800, 600, clear)).toEqual([{ x: 400, y: 352 }, { x: 400, y: 70 }, { x: 732, y: 100 }])
  expect(placeNames([name(50, 100)], 100, 600, clear)).toEqual([null])
})

it('keeps clear of the strip, the slips and the buttons, and has no names on a phone on its side with a card out', () => {
  const side = { top: 52, right: 0, bottom: 164, left: 0 }
  expect(clearForNames(side, 'landscape', false)).toEqual({ top: 116, right: 0, bottom: 196, left: 0 })
  expect(clearForNames({ ...side, right: 548 }, 'landscape', false)).toBeNull()
  expect(clearForNames({ top: 92, right: 496, bottom: 234, left: 0 }, 'laptop', false)).toMatchObject({ right: 496, bottom: 290 })
  expect(clearForNames({ top: 56, right: 0, bottom: 258, left: 0 }, 'portrait', true)).toMatchObject({ top: 156, bottom: 290 }) // under the ways to look, and the way to the world
})

it('counts a dream that somebody else has too as yours', () => {
  const players = [{ id: 'bea', name: 'Bea', dreamId: 'starbonne' }, { id: 'me', name: 'Ada', dreamId: 'starbonne' }, { id: 'cal', name: 'Yours', dreamId: 'ark' }]
  expect(whoseIs('starbonne', players, 'me')).toEqual({ more: 'Bea, Yours', mine: true })
  expect(whoseIs('ark', players, 'me')).toEqual({ more: 'Yours', mine: false }) // which is what Cal is called
  expect(whoseIs('castle', players, 'me')).toEqual({ more: null, mine: false })
})

it('puts no name under the ways to look at the left of a laptop', () => {
  const name = { x: 60, y: 120, wide: 100, high: 40 }
  const clear = { top: 92, right: 0, bottom: 290, left: 0 }
  expect(placeNames([name], 1366, 768, clear, keptFor('laptop'))).toEqual([null])
  expect(placeNames([{ ...name, y: 200 }], 1366, 768, clear, keptFor('laptop'))[0]).toMatchObject({ y: 212 })
  expect(placeNames([name], 1366, 768, clear)[0]).toMatchObject({ y: 120 })
})
