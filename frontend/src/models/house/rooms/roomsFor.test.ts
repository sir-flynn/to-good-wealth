import { beforeEach, expect, it, vi } from 'vitest'
import type { RoomsGeometry } from './build'

const furnish = vi.hoisted(() => vi.fn())
vi.mock('../../dreams/load/workshop', () => ({ furnish }))

const made = (): RoomsGeometry => ({ inside: null, outside: null, glass: null })
let roomsFor: typeof import('./roomsFor').roomsFor
beforeEach(async () => {
  furnish.mockReset().mockImplementation(async () => made())
  vi.resetModules()
  roomsFor = (await import('./roomsFor')).roomsFor
})

it('has each part made once, also for whoever asks while it is being made', async () => {
  const first = roomsFor('soft', 'rooms')
  expect(roomsFor('soft', 'rooms')).toBe(first)
  await first
  expect(roomsFor('soft', 'rooms')).toBe(first)
  await roomsFor('soft', 'close')
  expect(furnish.mock.calls.map(([making, part]) => [making, part])).toEqual([['soft', 'rooms'], ['soft', 'close']])
})

it('keeps those of one level only', async () => {
  const fine = await roomsFor('fine', 'rooms')
  await roomsFor('plain', 'rooms')
  expect(await roomsFor('fine', 'rooms')).not.toBe(fine)
  expect(furnish).toHaveBeenCalledTimes(3)
})

it('tries again after a failure', async () => {
  furnish.mockRejectedValueOnce(new Error('It could not be downloaded.'))
  await expect(roomsFor('soft', 'rooms')).rejects.toThrow('downloaded')
  await expect(roomsFor('soft', 'rooms')).resolves.toEqual(made())
})

it('does not hand out what has just been given up, and keeps what was ready before', async () => {
  const [early, late] = [new AbortController(), new AbortController()]
  const dropped = roomsFor('soft', 'rooms', early.signal)
  expect(furnish.mock.calls[0][2]).toBe(early.signal)
  early.abort()
  const wanted = roomsFor('soft', 'rooms', late.signal)
  expect(wanted).not.toBe(dropped)
  await wanted
  late.abort()
  expect(roomsFor('soft', 'rooms')).toBe(wanted)
})
