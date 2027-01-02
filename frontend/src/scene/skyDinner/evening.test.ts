import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { useSettings } from '../../settings/store'
import { director } from '../camera/director'
import { useBoard } from '../store'
import { endEvening, goToDinner, isAwayAtDinner, leaveDinner, PATIENCE_MS, prepareDinner, satDown, skipToTable, useEvening, wayToDinner } from './evening'

const now = () => useEvening.getState()
const at = (stage: 'up' | 'table') => useEvening.setState({ stage })

beforeEach(() => vi.useFakeTimers())
afterEach(() => {
  endEvening({ failed: false, lost: false })
  useSettings.setState({ reducedMotion: false })
  useBoard.setState({ picture: 'drawn' })
  director.setNeeded(false)
  vi.useRealTimers()
})

it('is fetched for an invitation, and nobody has gone anywhere', () => {
  prepareDinner()
  expect(now()).toMatchObject({ wanted: true, stage: null, id: null })
})

it('goes through the evening, where only the scene says how far it has come', () => {
  expect(goToDinner('dinner-4')).toBe(true)
  expect(now()).toMatchObject({ stage: 'making', id: 'dinner-4', wanted: true })
  expect(isAwayAtDinner(now())).toBe(false)
  satDown()
  skipToTable()
  expect(now()).toMatchObject({ stage: 'making', skip: false })
  at('up')
  expect(isAwayAtDinner(now())).toBe(true)
  satDown()
  expect(now().stage).toBe('up')
  skipToTable()
  expect(now().skip).toBe(true)
  at('table')
  satDown()
  satDown()
  expect(now().stage).toBe('after')
  leaveDinner()
  expect(now()).toMatchObject({ stage: 'after', hurry: true })
  endEvening()
  leaveDinner()
  expect(now()).toMatchObject({ stage: null, id: null, hurry: false, wanted: false })
})

it('never minds while it is made, and gives up in the end', () => {
  goToDinner('dinner-4')
  leaveDinner()
  expect(now()).toMatchObject({ stage: null, failed: false })
  goToDinner('dinner-4')
  vi.advanceTimersByTime(PATIENCE_MS)
  expect(now()).toMatchObject({ stage: null, failed: true })
  goToDinner('dinner-4')
  expect(now().failed).toBe(false)
  at('up')
  vi.advanceTimersByTime(PATIENCE_MS)
  expect(now().stage).toBe('up')
})

it('stays at the board while the table waits on them, and with less motion, no picture or a card that has given up', () => {
  director.setNeeded(true)
  expect(goToDinner('dinner-4')).toBe(false)
  director.setNeeded(false)
  useSettings.setState({ reducedMotion: true })
  expect(wayToDinner()).toBe('still')
  expect(goToDinner('dinner-4')).toBe(false)
  useSettings.setState({ reducedMotion: false })
  useBoard.setState({ picture: 'failed' })
  expect(wayToDinner()).toBe('still')
  useBoard.setState({ picture: 'drawn' })
  useEvening.setState({ lost: true })
  expect(wayToDinner()).toBe('still')
})
