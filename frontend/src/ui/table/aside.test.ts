import { expect, it } from 'vitest'
import { asidePlace, clearBeside, footPlace, liesFlat } from './aside'
import { layOf } from './lay'
import { type Box, placesFor } from './places'

const WINDOWS = '1366x768 1366x650 1280x720 1024x768 960x560 1920x1080 390x844 390x664 360x740 844x390 740x360 667x375 768x1024 320x640'.split(' ').map((size) => size.split('x').map(Number) as [number, number])
const meet = (a: Box, b: Box) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]

it.each(WINDOWS)('has room for the small card on %d by %d, clear of everything that lies there', (width, height) => {
  for (const ring of ['inner', 'outer'] as const) for (const dice of [true, false]) for (const crowded of [true, false]) for (const news of [0, 88]) {
    const places = placesFor(width, height, { ring })
    const aside = asidePlace(places, width, height, { dice, crowded, news })!
    const flat = places.form === 'side' && liesFlat(width)
    const [left, top, right, bottom] = aside
    expect(left).toBeGreaterThanOrEqual(0)
    expect(right).toBeLessThanOrEqual(width)
    expect(right - left).toBeGreaterThanOrEqual(240)
    if (!news) expect(bottom - top).toBeGreaterThanOrEqual(100)
    for (const [name, box] of Object.entries(places.at)) {
      if (!box || name === 'bay' || (name === 'dice' && !dice)) continue // the first makes way, and the second has gone
      const lies: Box = name === 'dice' && flat ? [box[0], box[3] - 66, box[2], box[3]] : box // beside their words, and not above them
      expect(meet(aside, lies), `${name}, ${ring}, ${news}`).toBe(false)
    }
  }
})

it.each(WINDOWS)('tells the camera of it on %d by %d, and leaves it some of the board', (width, height) => {
  const places = placesFor(width, height, { ring: 'outer' })
  const aside = asidePlace(places, width, height, { dice: true, crowded: false, news: 0 })!
  const high = aside[3] - aside[1]
  const clear = clearBeside(places, width, height, aside, high, 0)
  const board: Box = [clear.left, clear.top, width - clear.right, height - clear.bottom]
  expect(board[2] - board[0]).toBeGreaterThanOrEqual(250)
  expect(board[3] - board[1]).toBeGreaterThanOrEqual(60)
  expect(meet(board, aside)).toBe(false)
  expect(clearBeside(places, width, height, aside, 0, 0)).toEqual(places.clear)
})

it('puts the way to the whole bay where it is drawn, and beside a card that is there', () => {
  const places = placesFor(1366, 768, { ring: 'outer' })
  const [, , right, bottom] = places.at.bay!
  expect(footPlace(places, 1366, 768, null, 0, 0)).toMatchObject({ right: 1366 - right, bottom: 768 - bottom })
  const aside = asidePlace(places, 1366, 768, { dice: true, crowded: false, news: 0 })!
  expect(1366 - footPlace(places, 1366, 768, aside, 200, 0)!.right).toBeLessThan(aside[0] - 28)
  expect(footPlace(placesFor(1366, 768, { strip: true }), 1366, 768, null, 0, 0)).toBeNull()
})

it('deals a card only to whoever it is for', () => {
  expect(layOf('roll', true)).toBe('dice')
  for (const stage of ['watch', 'moving'] as const) expect(layOf(stage, true)).toBe('small')
  for (const stage of ['card', 'letter', 'sleeping'] as const) expect([layOf(stage, true), layOf(stage, false)]).toEqual(['dealt', 'small'])
  for (const stage of ['dream', 'clock', 'legacy', 'paused', 'opening'] as const) expect(layOf(stage, false)).toBe('dealt')
})
